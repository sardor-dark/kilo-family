export default function SetupNotice() {
  return (
    <div className="setup-notice">
      <h1>Kilo Family: sozlash kerak</h1>
      <p>Supabase ulanmagan. Quyidagilarni qiling:</p>
      <ol>
        <li>Loyiha papkasida <code>.env.example</code> faylidan nusxa olib, <code>.env</code> deb nomlang.</li>
        <li>Unga Supabase'dan olingan <code>VITE_SUPABASE_URL</code> va <code>VITE_SUPABASE_ANON_KEY</code> ni yozing.</li>
        <li>Terminalda <code>Ctrl + C</code> bosib, <code>npm run dev</code> ni qayta ishga tushiring.</li>
      </ol>
      <p>Batafsil: <code>README.md</code> faylining 3-qadami.</p>
    </div>
  );
}
