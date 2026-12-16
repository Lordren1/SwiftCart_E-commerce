'use client';

import Image from "next/image";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";


const roles = ["customer", "seller", "admin"];


export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalUsers: 0,
    limit: 10,
  });

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  // Fetch users whenever search, filter or page changes.
  useEffect(() => {
    const controller = new AbortController();
    
    async function fetchUsers() {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams({
          search,
          page: String(page),
          limit: "10",
        });

        if (roleFilter !== "all") {
          params.set("role", roleFilter);
        }

        const response = await fetch(
          `/api/admin/users?${params.toString()}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to retrieve users."
          );
        }

        setUsers(data.users);
        setPagination(data.pagination);

      } catch (error) {
        if (error.name !== "AbortError") {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchUsers();

    return () => controller.abort();
  }, [search, roleFilter, page]);

  // Update a user's role
  async function handleRoleChange(userId, newRole) {
    const user = users.find((item) => item._id === userId);

    if (!user || user.role === newRole) return;

    const confirmed = window.confirm(
      `Change ${user.name}'s role from ${user.role || "unassigned"} to ${newRole}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(userId);

      const response = await fetch(
        `/api/admin/users/${userId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ role: newRole }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update user role."
        );
      }

      setUsers((previousUsers) => 
        previousUsers.map((item) => 
          item._id === userId
            ? { ...item, role: data.user.role }
            : item
        )
      )


      toast.success("User role updated successfully.");

    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  function getRoleStyle(role) {
    switch (role) {
      case "admin":
        return "bg-purple-100 text-purple-700";

      case "seller":
        return "bg-blue-100 text-blue-700";

      default: 
        return "bg-gray-100 text-gray-700";
    }
  }

  function getInitials(name) {
    return (
      name
        ?.splite(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "U"
    );
  }

  return (
    <>
      <div className="w-full p-4 sm:p-6 lg:p-8">
        {/* Page heading */}
        <div className="mb-7">
          <h1 className="text-2xl font-semibold text-gray-800">
            User Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage registered users and their account permissions.
          </p>
        </div>

        {/* Total users */}
        <div className="mb-6 rounded-lg border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500"> Total registered users</p>

          <p className="mt-2 text-3xl font-semibold text-gray-800">
            {pagination.totalUsers}
          </p>
        </div>

        {/* Search and filter */}
        <div className="mb-6 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <input 
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email..."
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-600"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-600"
          >
            <option value="all">All roles</option>
            <option value="customer">Customers</option>
            <option value="seller">Sellers</option>
            <option value="admin">Administrators</option>
          </select>
        </div>

        {/* Error messsage */}
        {error && (
          <div className="mb-5 rounded-lg bg-reed-50 p-4 text-sm taxt-red-600">
            {error}
          </div>
        )}

        {/* Users table */}
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
              <tr>
                <th className="px-5 py-4 font-medium">User</th>
                <th className="px-5 py-4 font-medium">Email</th>
                <th className="px-5 py-4 font-medium">Role</th>
                <th className="px-5 py-4 font-medium">Date joined</th>
                <th className="px-5 py-4 font-medium">Manage role</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-5 py-12 text-center text-gray-500">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-gray-500">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50">
                    {/* User profile */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {user.imageUrl ? (
                          <Image 
                            src={user.imageUrl}
                            alt=""
                            width={10}
                            height={10}
                            className="h-10 w-10 rounded-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-100 font-semibold text-cyan-700">
                            {getInitials(user.name)}
                          </div>
                        )}

                        <span className="font-medium text-gray-800">
                          {user.name}
                        </span>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-5 py-4 text-gray-600">
                      {user.email}
                    </td>

                    {/* Current role */}
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${getRoleStyle(user.role)}`}
                      >
                        {user.role || "unassigned"}
                      </span>
                    </td>

                    {/* Rgistration date */}
                    <td className="px-5 py-4 text-gray-600">
                      {user.createdAt 
                        ? new Date(user.createdAt).toLocaleDateString("en-NG")
                        : "N/A"
                      }
                    </td>

                    {/* Role management */}
                    <td className="px-5 py-4">
                      <select
                        value={user.role || ""}
                        disabled={updatingId === user._id || !user.role}
                        onChange={(e) =>
                          handleRoleChange(user._id, e.target.value)
                        }
                        className="rounded-md border border-gray-300 bg-white px-3 py-2 text-xs capitalize outline-none focus:border-cyan-600 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`Change role for ${user.name}`}
                      >
                        {roles.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>

                      {updatingId === user._id && (
                        <span className="ml-2 text-xs text-gray-500">
                          Saving...
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-5 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-gray-500">
            Showing {users.length} of {pagination.totalUsers} users
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((previous) => previous - 1)}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              Page {pagination.currentPage} of {Math.max(1, pagination.totalPages)}
            </span>

            <button
              type="button"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((previous) => previous + 1)}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </>
  );
}