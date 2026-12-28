import { useEffect, useState } from "react";

/** Memuat bahan gambar. Hasilnya { asset, failed }, supaya halaman bisa menampilkan daftar biasa kalau gagal. */
export function useAsset(get, key) {
  const [state, setState] = useState({ asset: null, failed: false });
  useEffect(() => {
    let active = true;
    get(key).then(
      (asset) => { if (active) setState({ asset, failed: false }); },
      () => { if (active) setState({ asset: null, failed: true }); },
    );
    return () => { active = false; };
  }, [get, key]);
  return state;
}
