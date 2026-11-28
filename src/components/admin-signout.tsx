"use client";
export function AdminSignOut() {
  return <button className="admin-signout" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.assign("/admin/login"); }}>Sign out</button>;
}
