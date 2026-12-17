import type { PGlite } from "@electric-sql/pglite";

type Row = Record<string, unknown>;
type Mode = "select" | "insert" | "update" | "upsert";
type Result = { data: Row | Row[] | null; error: { message: string } | null; count?: number };

type Filter =
  | { kind: "eq"; column: string; value: unknown }
  | { kind: "is"; column: string; value: null }
  | { kind: "in"; column: string; value: unknown[] }
  | { kind: "not"; column: string; operator: string; value: unknown }
  | { kind: "or"; expression: string };

const IDENT = /^[a-z_][a-z0-9_]*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function quote(name: string) {
  if (!IDENT.test(name)) throw new Error(`Unexpected column ${name}`);
  return `"${name}"`;
}

function placeholder(value: unknown, params: unknown[]) {
  const textArray = Array.isArray(value) && value.every((item) => item === null || typeof item !== "object");
  const json = Array.isArray(value) ? !textArray : Boolean(value) && typeof value === "object";
  params.push(json ? JSON.stringify(value) : value);
  const index = `$${params.length}`;
  if (json) return `${index}::jsonb`;
  if (textArray) return `${index}::text[]`;
  if (typeof value === "string" && UUID.test(value)) return `${index}::uuid`;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return `${index}::timestamptz`;
  return index;
}

class Query {
  private mode: Mode = "select";
  private columns = "*";
  private filters: Filter[] = [];
  private payload: Row | Row[] | null = null;
  private conflict: string | null = null;
  private orders: { column: string; ascending: boolean }[] = [];
  private limitCount: number | null = null;
  private returning = false;
  private head = false;

  constructor(
    private readonly db: PGlite,
    private readonly table: string,
  ) {}

  select(columns = "*", options?: { count?: "exact"; head?: boolean }) {
    if (this.mode === "select") this.columns = columns;
    else this.returning = true;
    if (this.mode !== "select" && columns !== "*") this.columns = columns;
    if (options?.head) this.head = true;
    return this;
  }

  insert(payload: Row | Row[]) {
    this.mode = "insert";
    this.payload = payload;
    return this;
  }

  update(payload: Row) {
    this.mode = "update";
    this.payload = payload;
    return this;
  }

  upsert(payload: Row, options?: { onConflict?: string }) {
    this.mode = "upsert";
    this.payload = payload;
    this.conflict = options?.onConflict ?? null;
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push({ kind: "eq", column, value });
    return this;
  }

  is(column: string, value: null) {
    this.filters.push({ kind: "is", column, value });
    return this;
  }

  in(column: string, value: unknown[]) {
    this.filters.push({ kind: "in", column, value });
    return this;
  }

  not(column: string, operator: string, value: unknown) {
    this.filters.push({ kind: "not", column, operator, value });
    return this;
  }

  or(expression: string) {
    this.filters.push({ kind: "or", expression });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orders.push({ column, ascending: options?.ascending !== false });
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  maybeSingle(): Promise<{ data: Row | null; error: { message: string } | null }> {
    return this.execute(true).then((result) => ({ data: Array.isArray(result.data) ? null : result.data, error: result.error }));
  }

  single(): Promise<{ data: Row | null; error: { message: string } | null }> {
    return this.maybeSingle();
  }

  then<T>(resolve: (value: { data: Row[] | null; error: { message: string } | null; count?: number }) => T, reject?: (reason: unknown) => T) {
    return this.execute(false).then((result) => resolve({
      data: Array.isArray(result.data) || result.data === null ? result.data : [result.data],
      error: result.error,
      count: result.count,
    }), reject);
  }

  private where(params: unknown[]) {
    const parts = this.filters.map((filter) => {
      if (filter.kind === "eq") return `${quote(filter.column)} = ${placeholder(filter.value, params)}`;
      if (filter.kind === "is") return `${quote(filter.column)} is null`;
      if (filter.kind === "in") {
        if (filter.value.length === 0) return "false";
        const cast = filter.value.every((item) => typeof item === "string" && UUID.test(item)) ? "::uuid[]" : "::text[]";
        params.push(filter.value);
        return `${quote(filter.column)} = any($${params.length}${cast})`;
      }
      if (filter.kind === "not") return `${quote(filter.column)} is not null`;
      const group = filter.expression.split(",").map((part) => {
        const [column, operator, ...rest] = part.split(".");
        if (!column || !operator) throw new Error(`Unexpected filter ${part}`);
        if (operator === "is") return `${quote(column)} is null`;
        if (operator === "lt") return `${quote(column)} < ${placeholder(rest.join("."), params)}`;
        throw new Error(`Unexpected filter ${part}`);
      });
      return `(${group.join(" or ")})`;
    });
    return parts.length > 0 ? ` where ${parts.join(" and ")}` : "";
  }

  private columnList() {
    if (this.columns.trim() === "*") return "*";
    return this.columns.split(",").map((column) => quote(column.trim())).join(", ");
  }

  private async execute(single: boolean): Promise<Result> {
    const params: unknown[] = [];
    let sql = "";
    try {
      if (this.mode === "select") {
        const columns = this.head ? "count(*)::int as count" : this.columnList();
        const order = this.orders.map((item) => `${quote(item.column)} ${item.ascending ? "asc" : "desc"}`).join(", ");
        sql = `select ${columns} from public.${quote(this.table)}${this.where(params)}${order ? ` order by ${order}` : ""}${this.limitCount !== null ? ` limit ${this.limitCount}` : ""}`;
      } else if (this.mode === "insert" || this.mode === "upsert") {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}];
        const keys = Object.keys(rows[0] ?? {});
        const values = rows
          .map((row) => `(${keys.map((key) => placeholder(row[key], params)).join(", ")})`)
          .join(", ");
        sql = `insert into public.${quote(this.table)} (${keys.map(quote).join(", ")}) values ${values}`;
        if (this.mode === "upsert" && this.conflict) {
          const assignments = keys.filter((key) => key !== this.conflict).map((key) => `${quote(key)} = excluded.${quote(key)}`);
          sql += ` on conflict (${quote(this.conflict)}) do update set ${assignments.join(", ")}`;
        }
        if (this.returning) sql += ` returning ${this.columnList()}`;
      } else {
        const row = (this.payload ?? {}) as Row;
        const keys = Object.keys(row);
        const assignments = keys.map((key) => `${quote(key)} = ${placeholder(row[key], params)}`).join(", ");
        sql = `update public.${quote(this.table)} set ${assignments}${this.where(params)}`;
        if (this.returning) sql += ` returning ${this.columnList()}`;
      }
      const result = await this.db.query<Row>(sql, params);
      if (this.head) return { data: null, error: null, count: Number(result.rows[0]?.count ?? 0) };
      if (!this.returning && this.mode !== "select") return { data: null, error: null };
      if (single) return { data: result.rows[0] ?? null, error: null };
      return { data: result.rows, error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(message);
      return { data: null, error: { message: `${message} :: ${sql}` }, count: this.head ? 0 : undefined };
    }
  }
}

export function pgliteClient(db: PGlite, files: Map<string, Uint8Array>) {
  return {
    from(table: string) {
      return new Query(db, table);
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      try {
        if (fn === "log_mobilisation_pass") {
          await db.transaction(async (tx) => {
            await tx.exec("select set_config('request.jwt.claim.role', 'service_role', true)");
            await tx.query("select public.log_mobilisation_pass($1::uuid, $2, $3::jsonb)", [
              args.p_mobilisation,
              args.p_note,
              JSON.stringify(args.p_steps ?? []),
            ]);
          });
          return { data: null, error: null };
        }
        if (fn === "finish_checklist_file") {
          const result = await db.transaction(async (tx) => {
            await tx.exec("select set_config('request.jwt.claim.role', 'service_role', true)");
            return tx.query<{ finish_checklist_file: string }>(
              `select public.finish_checklist_file($1::uuid, $2::uuid, $3, $4, $5, $6::text[], $7::jsonb) as finish_checklist_file`,
              [
                args.p_item,
                args.p_document,
                args.p_path,
                args.p_file_name,
                args.p_bytes,
                args.p_sources,
                JSON.stringify(args.p_edits ?? []),
              ],
            );
          });
          return { data: result.rows[0]?.finish_checklist_file ?? null, error: null };
        }
        return { data: null, error: { message: `Unexpected function ${fn}` } };
      } catch (error) {
        return { data: null, error: { message: error instanceof Error ? error.message : String(error) } };
      }
    },
    storage: {
      async getBucket() {
        return { data: { id: "documents" }, error: null };
      },
      async createBucket() {
        return { data: null, error: null };
      },
      from() {
        return {
          async upload(path: string, body: Uint8Array | Buffer) {
            files.set(path, body instanceof Uint8Array ? body : new Uint8Array(body));
            return { data: { path }, error: null };
          },
          async download(path: string) {
            const bytes = files.get(path);
            if (!bytes) return { data: null, error: { message: "missing" } };
            const copy = new ArrayBuffer(bytes.byteLength);
            new Uint8Array(copy).set(bytes);
            return { data: new Blob([copy]), error: null };
          },
        };
      },
    },
  };
}
