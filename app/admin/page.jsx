

export default function AdminDashboard() {

  return (
    <div className="min-h-screen bg-slate-50 p-5 md:p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Admin Dashboard
        </h1>

        <p className= "text-sm text-slate-500">
          Manage your SwiftCart store from one place
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-800">
          Welcome to SwiftCart Administration
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Your store management dashboard is ready.
          Dashboard statistics and management tools will appear here as we build them.
        </p>
      </div>
    </div>
  );
}