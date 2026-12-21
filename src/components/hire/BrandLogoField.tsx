'use client';

import { useState } from 'react';

export function BrandLogoField({ initialUrl, disabled }: { initialUrl: string; disabled?: boolean }) {
  const [preview, setPreview] = useState(initialUrl);
  return (
    <div className="brand-upload">
      <label className="fld drop-zone">
        <span>Upload your logo, or browse</span>
        <input
          className="sr-file"
          name="brandLogoFile"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setPreview(URL.createObjectURL(file));
          }}
        />
      </label>
      <input type="hidden" name="brandLogo" value={initialUrl} />
      <div className="brand-preview" aria-live="polite">
        {preview ? <img src={preview} alt="Logo preview" /> : <span>No logo uploaded yet</span>}
      </div>
    </div>
  );
}
