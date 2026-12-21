-- Interview bookings remember the zone the user selected.
-- Australia/Perth (AWST) is the standard when the column is empty.
-- This file is not applied to the live database from the app.

alter table interviews add column if not exists timezone text not null default 'Australia/Perth';
