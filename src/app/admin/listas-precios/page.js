"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import ConfirmDialog from "@/components/admin/price-lists/ConfirmDialog";
import PriceListFormModal from "@/components/admin/price-lists/PriceListFormModal";
import PriceListRuleModal from "@/components/admin/price-lists/PriceListRuleModal";
import { apiRequest } from "@/services/api";

import {
  deleteAdminPriceList,
  deleteAdminPriceListRule,
  getAdminPriceList,
  listAdminPriceListCollections,
  listAdminPriceListProducts,
  listAdminPriceLists,
} from "@/services/adminPriceLists.service";

const money = (value) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "Sin límite";

  const raw = String(value).slice(0, 10);
  const [year, month, day] = raw.split("-").map(Number);

  if (!year || !month || !day) return raw;

  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
};

const discountLabel = (rule) =>
  rule?.discount_type === "FIXED_AMOUNT"
    ? money(rule.discount_value)
    : `${Number(rule?.discount_value || 0).toLocaleString("es-CL", {
        maximumFractionDigits: 2,
      })}%`;

function PlusIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" {...props}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function EditIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
    </svg>
  );
}

function DeleteIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

function RefreshIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M20 6v5h-5" />
      <path d="M4 18v-5h5" />
      <path d="M18.5 9A7 7 0 0 0 6 6.5L4 9M5.5 15A7 7 0 0 0 18 17.5l2-2.5" />
    </svg>
  );
}

function UserPlusIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <path d="M19 8v6M16 11h6" />
    </svg>
  );
}

function CloseIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

const ASSIGNABLE_PRICE_LIST_ROLES = new Set([
  "CLIENTE",
  "USUARIO_EMPRESA",
]);

function PriceListUsersModal({
  open,
  priceList,
  assignedUsers = [],
  onClose,
  onSaved,
}) {
  const [users, setUsers] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [initialUserIds, setInitialUserIds] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const assignedUsersKey = useMemo(
    () =>
      assignedUsers
        .map((user) => String(user.user_id || user.id || ""))
        .filter(Boolean)
        .sort()
        .join("|"),
    [assignedUsers]
  );

  useEffect(() => {
    if (!open || !priceList?.id) return;

    let active = true;

    const loadUsers = async () => {
      try {
        setLoading(true);
        setError("");
        setSearch("");

        const assignedIds = assignedUsersKey
          ? assignedUsersKey.split("|")
          : [];

        setSelectedUserIds(assignedIds);
        setInitialUserIds(assignedIds);

        const assignedSet = new Set(assignedIds);
        const allUsers = [];
        let page = 1;
        let totalPages = 1;

        do {
          const response = await apiRequest(
            `/admin/users?status=ALL&page=${page}&limit=100`
          );

          const rows = Array.isArray(response?.data)
            ? response.data
            : [];

          allUsers.push(...rows);

          totalPages = Math.max(
            1,
            Number(response?.pagination?.total_pages || 1)
          );

          page += 1;
        } while (page <= totalPages && page <= 50);

        if (!active) return;

        const eligibleUsers = allUsers
          .filter((user) => {
            const role = String(user?.role || "")
              .trim()
              .toUpperCase();

            const isAssigned = assignedSet.has(
              String(user?.id || "")
            );

            return (
              (user?.is_active !== false &&
                ASSIGNABLE_PRICE_LIST_ROLES.has(role)) ||
              isAssigned
            );
          })
          .sort((a, b) => {
            const nameA = `${a?.first_name || ""} ${a?.last_name || ""}`
              .trim()
              .toLocaleLowerCase("es");
            const nameB = `${b?.first_name || ""} ${b?.last_name || ""}`
              .trim()
              .toLocaleLowerCase("es");

            return nameA.localeCompare(nameB, "es");
          });

        setUsers(eligibleUsers);
      } catch (loadError) {
        if (!active) return;
        setUsers([]);
        setError(
          loadError?.message ||
            "No fue posible cargar los usuarios disponibles."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadUsers();

    return () => {
      active = false;
    };
  }, [open, priceList?.id, assignedUsersKey]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return users;

    return users.filter((user) =>
      [
        user.first_name,
        user.last_name,
        user.email,
        user.rut,
        user.company_name,
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      )
    );
  }, [users, search]);

  const selectedSet = useMemo(
    () => new Set(selectedUserIds.map(String)),
    [selectedUserIds]
  );

  const toggleUser = (userId) => {
    const normalizedId = String(userId || "");
    if (!normalizedId || saving) return;

    setSelectedUserIds((current) => {
      const exists = current.some(
        (id) => String(id) === normalizedId
      );

      return exists
        ? current.filter((id) => String(id) !== normalizedId)
        : [...current, normalizedId];
    });
  };

  const handleSave = async () => {
    if (!priceList?.id || saving) return;

    const initialSet = new Set(initialUserIds.map(String));
    const desiredSet = new Set(selectedUserIds.map(String));

    const toRemove = [...initialSet].filter(
      (userId) => !desiredSet.has(userId)
    );
    const toAssign = [...desiredSet].filter(
      (userId) => !initialSet.has(userId)
    );

    try {
      setSaving(true);
      setError("");

      for (const userId of toRemove) {
        await apiRequest(
          `/admin/users/${encodeURIComponent(userId)}/price-list`,
          { method: "DELETE" }
        );
      }

      for (const userId of toAssign) {
        await apiRequest(
          `/admin/users/${encodeURIComponent(userId)}/price-list`,
          {
            method: "PUT",
            body: {
              price_list_id: priceList.id,
            },
          }
        );
      }

      await onSaved?.();
      onClose?.();
    } catch (saveError) {
      setError(
        saveError?.message ||
          "No fue posible guardar las asignaciones de usuarios."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-label="Asignar usuarios" className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] bg-white shadow-2xl">
        <div className="h-[3px] shrink-0 bg-gradient-to-r from-red-400 via-pink-400 to-violet-600" />
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-neutral-100 px-5 py-5 sm:px-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Lista de precios
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-black">
              Asignar usuarios
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              {priceList?.name || "Lista seleccionada"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-500 transition hover:bg-neutral-50 disabled:opacity-40"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-neutral-50 px-5 py-5 sm:px-6">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
            Cada usuario puede tener una sola lista de precios. Si seleccionas un usuario que ya posee otra lista, esta asignación la reemplazará.
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre, correo, RUT o empresa..."
              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm outline-none transition focus:border-black sm:max-w-md"
            />

            <span className="shrink-0 rounded-full bg-neutral-100 px-3 py-1.5 text-[11px] font-semibold text-neutral-600">
              {selectedUserIds.length} seleccionado(s)
            </span>
          </div>

          {error && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-5 space-y-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-2xl bg-neutral-100"
                />
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-neutral-200 px-5 py-10 text-center text-sm text-neutral-500">
              No hay usuarios disponibles para mostrar.
            </div>
          ) : (
            <div className="mt-5 space-y-2">
              {filteredUsers.map((user) => {
                const userId = String(user.id || "");
                const checked = selectedSet.has(userId);
                const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim();

                return (
                  <label
                    key={userId}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3.5 transition ${
                      checked
                        ? "border-black bg-neutral-50"
                        : "border-neutral-200 bg-white hover:border-neutral-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleUser(userId)}
                      disabled={saving}
                      className="mt-1 h-4 w-4 accent-black"
                    />

                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-neutral-100 text-sm font-semibold text-neutral-700" aria-hidden="true">{(fullName || user.email || "U").slice(0, 1).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-neutral-900">
                          {fullName || user.email || "Usuario"}
                        </p>
                        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
                          {user.role || "Usuario"}
                        </span>
                        {user.is_active === false && (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-red-600">
                            Inactivo
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 truncate text-xs text-neutral-500">
                        {user.email || "Sin correo"}
                        {user.rut ? ` · ${user.rut}` : ""}
                      </p>

                      {user.company_name && (
                        <p className="mt-1 truncate text-[11px] text-neutral-400">
                          {user.company_name}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-11 rounded-xl border border-black/10 bg-white px-5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-black px-5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-40"
          >
            <UserPlusIcon className="h-5 w-5" />
            {saving ? "Guardando..." : "Guardar asignaciones"}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
          : "bg-neutral-100 text-neutral-500 ring-1 ring-neutral-200"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-neutral-400"
        }`}
      />
      {active ? "Activa" : "Inactiva"}
    </span>
  );
}

function CrmIcon({ name, className = "h-5 w-5" }) {
  const paths = { list: "M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1", check: "M5 12l4 4L19 6", percent: "M5 19L19 5M7 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M17 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4", users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-4M17 3a4 4 0 0 1 0 8", search: "M21 21l-5-5M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14", package: "M3 7l9-4 9 4v10l-9 4-9-4V7l9 5 9-5M12 12v9", layers: "M12 3l9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={paths[name] || paths.list} /></svg>;
}

function MetricCard({ label, value, caption }) {
  return (
    <article className="rounded-[24px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-600">{label}</p>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${label === "Activas" ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-800"}`}><CrmIcon name={{ Listas: "list", Activas: "check", Reglas: "percent", Usuarios: "users" }[label]} /></span>
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-black">
        {value}
      </p>
      <p className="mt-1 text-xs text-neutral-500">{caption}</p>
    </article>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="rounded-[24px] border border-dashed border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
      <p className="text-sm font-semibold text-neutral-700">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-neutral-500">
        {text}
      </p>
    </div>
  );
}

export default function AdminPriceListsPage() {
  const [priceLists, setPriceLists] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedPriceList, setSelectedPriceList] = useState(null);
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);

  const [loadingLists, setLoadingLists] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [pageError, setPageError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [detailTab, setDetailTab] = useState("rules");

  const [formModal, setFormModal] = useState({
    open: false,
    mode: "create",
    priceList: null,
  });

  const [ruleModal, setRuleModal] = useState({
    open: false,
    mode: "create",
    scope: "PRODUCT",
    rule: null,
  });

  const [confirm, setConfirm] = useState({
    open: false,
    type: "",
    target: null,
  });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [usersModalOpen, setUsersModalOpen] = useState(false);

  const loadLists = useCallback(async (preferredId = "") => {
    try {
      setLoadingLists(true);
      setPageError("");

      const response = await listAdminPriceLists();
      const rows = Array.isArray(response?.data) ? response.data : [];
      setPriceLists(rows);

      const nextId =
        preferredId && rows.some((item) => item.id === preferredId)
          ? preferredId
          : selectedId && rows.some((item) => item.id === selectedId)
            ? selectedId
            : rows[0]?.id || "";

      setSelectedId(nextId);
      return nextId;
    } catch (error) {
      setPageError(error?.message || "No fue posible cargar las listas de precios.");
      return "";
    } finally {
      setLoadingLists(false);
    }
  }, [selectedId]);

  const loadDetail = useCallback(async (priceListId) => {
    if (!priceListId) {
      setSelectedPriceList(null);
      return;
    }

    try {
      setLoadingDetail(true);
      setPageError("");

      const response = await getAdminPriceList(priceListId);
      setSelectedPriceList(response?.data || null);
    } catch (error) {
      setPageError(error?.message || "No fue posible cargar el detalle de la lista.");
      setSelectedPriceList(null);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const loadCatalogOptions = useCallback(async () => {
    try {
      setLoadingCatalog(true);

      const [productsResponse, collectionsResponse] = await Promise.all([
        listAdminPriceListProducts(),
        listAdminPriceListCollections(),
      ]);

      setProducts(
        Array.isArray(productsResponse?.products) ? productsResponse.products : []
      );
      setCollections(
        Array.isArray(collectionsResponse?.collections)
          ? collectionsResponse.collections
          : []
      );
    } catch (error) {
      console.error("No fue posible cargar productos/colecciones:", error);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadLists();
    loadCatalogOptions();
  }, []);

  useEffect(() => {
    loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const refreshAll = useCallback(
    async (preferredId = selectedId) => {
      const nextId = await loadLists(preferredId);
      if (nextId) {
        await loadDetail(nextId);
      }
    },
    [loadLists, loadDetail, selectedId]
  );

  const filteredLists = useMemo(() => {
    const term = search.trim().toLowerCase();

    return priceLists.filter((item) => {
      const matchesSearch =
        !term ||
        [item.name, item.description].some((value) =>
          String(value || "").toLowerCase().includes(term)
        );

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && item.is_active) ||
        (statusFilter === "INACTIVE" && !item.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [priceLists, search, statusFilter]);

  const metrics = useMemo(() => {
    return {
      total: priceLists.length,
      active: priceLists.filter((item) => item.is_active).length,
      rules: priceLists.reduce(
        (sum, item) => sum + Number(item.rules_count || 0),
        0
      ),
      users: priceLists.reduce(
        (sum, item) => sum + Number(item.assigned_users_count || 0),
        0
      ),
    };
  }, [priceLists]);

  const rules = Array.isArray(selectedPriceList?.rules)
    ? selectedPriceList.rules
    : [];
  const assignedUsers = Array.isArray(selectedPriceList?.assigned_users)
    ? selectedPriceList.assigned_users
    : [];

  const openCreateList = () => {
    setFormModal({ open: true, mode: "create", priceList: null });
  };

  const openEditList = () => {
    if (!selectedPriceList) return;
    setFormModal({
      open: true,
      mode: "edit",
      priceList: selectedPriceList,
    });
  };

  const openCreateRule = (scope) => {
    if (!selectedPriceList || loadingCatalog) return;

    setRuleModal({
      open: true,
      mode: "create",
      scope,
      rule: null,
    });
  };

  const openEditRule = (rule) => {
    setRuleModal({
      open: true,
      mode: "edit",
      scope: rule.scope_type,
      rule,
    });
  };

  const handleListSaved = async (saved) => {
    setMessage("Lista de precios guardada correctamente.");
    await refreshAll(saved?.id || selectedId);
  };

  const handleRuleSaved = async () => {
    setMessage("Regla de descuento guardada correctamente.");
    await refreshAll(selectedId);
  };

  const handleUserAssignmentsSaved = async () => {
    setMessage("Asignaciones de usuarios actualizadas correctamente.");
    await refreshAll(selectedId);
  };

  const requestDeleteList = () => {
    if (!selectedPriceList) return;
    setConfirm({
      open: true,
      type: "list",
      target: selectedPriceList,
    });
  };

  const requestDeleteRule = (rule) => {
    setConfirm({
      open: true,
      type: "rule",
      target: rule,
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirm.target) return;

    try {
      setConfirmLoading(true);
      setPageError("");

      if (confirm.type === "list") {
        await deleteAdminPriceList(confirm.target.id);
        setMessage("Lista de precios eliminada correctamente.");
        setConfirm({ open: false, type: "", target: null });
        setSelectedPriceList(null);
        setSelectedId("");
        await loadLists("");
      } else {
        await deleteAdminPriceListRule(selectedId, confirm.target.id);
        setMessage("Regla eliminada correctamente.");
        setConfirm({ open: false, type: "", target: null });
        await refreshAll(selectedId);
      }
    } catch (error) {
      setPageError(error?.message || "No fue posible completar la eliminación.");
      setConfirm({ open: false, type: "", target: null });
    } finally {
      setConfirmLoading(false);
    }
  };

  const selectedRuleLabel = (rule) =>
    rule.scope_type === "PRODUCT"
      ? `${rule.product_sku || "Sin SKU"} · ${rule.product_name || "Producto"}`
      : rule.collection_name || "Colección";

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <header className="overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,.05)]">
          <div className="h-[3px] bg-gradient-to-r from-red-400 via-pink-400 to-violet-600" />
          <div className="flex flex-col gap-5 px-6 py-6 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              Laminati · Backoffice
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">
              Listas de precios
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-neutral-500">
              Crea descuentos por producto o colección y administra las listas que luego podrás asignar a cada cliente.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => refreshAll()}
              title="Actualizar" aria-label="Actualizar"
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-black/10 bg-white w-11 justify-center text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              <RefreshIcon className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={openCreateList}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-black px-5 text-sm font-semibold text-white transition hover:bg-neutral-800"
            >
              <PlusIcon className="h-5 w-5" />
              Nueva lista
            </button>
          </div>
                  </div>
        </header>

        <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Listas"
            value={metrics.total}
            caption="Condiciones comerciales creadas"
          />
          <MetricCard
            label="Activas"
            value={metrics.active}
            caption="Disponibles para asignación"
          />
          <MetricCard
            label="Reglas"
            value={metrics.rules}
            caption="Productos y colecciones configurados"
          />
          <MetricCard
            label="Usuarios"
            value={metrics.users}
            caption="Asignaciones actuales"
          />
        </section>

        {(pageError || message) && (
          <div className="mt-5 space-y-2">
            {pageError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {pageError}
              </div>
            )}
            {message && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {message}
              </div>
            )}
          </div>
        )}

        <section className="mt-5 rounded-[26px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)] sm:p-6">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_auto]">
            <div className="relative min-w-0"><CrmIcon name="search" className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-neutral-500" />
            <input aria-label="Buscar listas"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar lista por nombre o descripción..."
              className="h-11 w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-black"
            /></div>

            <select aria-label="Estado de la lista"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-11 rounded-xl border border-neutral-200 bg-white px-3.5 text-sm outline-none transition focus:border-black"
            >
              <option value="ALL">Todas las listas</option>
              <option value="ACTIVE">Solo activas</option>
              <option value="INACTIVE">Solo inactivas</option>
            </select>
            <button type="button" onClick={() => { setSearch(""); setStatusFilter("ALL"); }} className="h-11 rounded-xl border border-neutral-200 px-4 text-sm font-medium">Limpiar</button>
          </div>
        </section>

        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(250px,300px)_minmax(0,1fr)] items-start">
          <section className="rounded-[26px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)] sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                  Listas creadas
                </p>
                <p className="mt-1 text-sm font-semibold text-neutral-800">
                  {filteredLists.length} resultado(s)
                </p>
              </div>
            </div>

            {loadingLists ? (
              <div className="space-y-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-28 animate-pulse rounded-2xl bg-neutral-100"
                  />
                ))}
              </div>
            ) : filteredLists.length === 0 ? (
              <EmptyState
                title="No hay listas para mostrar"
                text="Crea una nueva lista o modifica los filtros de búsqueda."
              />
            ) : (
              <div className="space-y-2">
                {filteredLists.map((item) => {
                  const active = item.id === selectedId;

                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => { setSelectedId(item.id); setDetailTab("rules"); }}
                      aria-pressed={active}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-black bg-black text-white shadow-sm"
                          : "border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <CrmIcon name="list" className="mb-3 h-5 w-5" />
                          <p className="break-words text-base font-semibold">
                            {item.name}
                          </p>
                          <p
                            className={`mt-1 line-clamp-2 text-xs leading-5 ${
                              active ? "text-white/65" : "text-neutral-500"
                            }`}
                          >
                            {item.description || "Sin descripción"}
                          </p>
                        </div>

                        <span
                          className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${
                            item.is_active ? "bg-emerald-500" : "bg-neutral-300"
                          }`}
                        />
                      </div>

                      <div
                        className={`mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium ${
                          active ? "text-white/70" : "text-neutral-500"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1"><CrmIcon name="percent" className="h-4 w-4" />{item.rules_count || 0} reglas</span>
                        <span className="inline-flex items-center gap-1"><CrmIcon name="users" className="h-4 w-4" />{item.assigned_users_count || 0} usuarios</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="min-w-0 rounded-[28px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)] sm:p-6 lg:p-7">
            {loadingDetail ? (
              <div className="space-y-4">
                <div className="h-8 w-64 animate-pulse rounded-xl bg-neutral-100" />
                <div className="h-20 animate-pulse rounded-2xl bg-neutral-100" />
                <div className="h-56 animate-pulse rounded-2xl bg-neutral-100" />
              </div>
            ) : !selectedPriceList ? (
              <EmptyState
                title="Selecciona una lista"
                text="El detalle de reglas, vigencia y usuarios asignados aparecerá aquí."
              />
            ) : (
              <>
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-semibold tracking-[-0.04em] text-black sm:text-3xl">
                        {selectedPriceList.name}
                      </h2>
                      <StatusBadge active={selectedPriceList.is_active} />
                    </div>

                    <p className="mt-2 max-w-3xl text-sm leading-6 text-neutral-500">
                      {selectedPriceList.description || "Sin descripción."}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-neutral-500">
                      <span className="rounded-full bg-neutral-100 px-3 py-1.5">
                        Desde: {formatDate(selectedPriceList.valid_from)}
                      </span>
                      <span className="rounded-full bg-neutral-100 px-3 py-1.5">
                        Hasta: {formatDate(selectedPriceList.valid_until)}
                      </span>
                      <span className="rounded-full bg-neutral-100 px-3 py-1.5">
                        {rules.length} reglas
                      </span>
                      <span className="rounded-full bg-neutral-100 px-3 py-1.5">
                        {assignedUsers.length} usuarios
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setUsersModalOpen(true)}
                      title="Asignar usuarios" aria-label="Asignar usuarios"
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-black w-11 justify-center text-sm font-semibold text-white transition hover:bg-neutral-800"
                    >
                      <UserPlusIcon className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={openEditList}
                      title="Editar" aria-label="Editar"
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-black/10 bg-white w-11 justify-center text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
                    >
                      <EditIcon className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={requestDeleteList}
                      title="Eliminar" aria-label="Eliminar"
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-red-200 bg-white w-11 justify-center text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <DeleteIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2 border-b border-neutral-200 pb-4" aria-label="Vista de detalle">
                  {[["rules", "Reglas de descuento", rules.length], ["users", "Usuarios asignados", assignedUsers.length]].map(([key, label, count]) => <button key={key} type="button" aria-pressed={detailTab === key} onClick={() => setDetailTab(key)} className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${detailTab === key ? "border-black bg-black text-white" : "border-neutral-200 bg-white text-neutral-700"}`}><CrmIcon name={key === "rules" ? "percent" : "users"} className="h-5 w-5" />{label}<span className="text-xs opacity-70">{count}</span></button>)}
                </div>
                {detailTab === "rules" && <div className="mt-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                        Reglas de descuento
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-neutral-900">
                        Productos y colecciones
                      </h3>
                      <p className="mt-1 text-xs text-neutral-500">
                        Una regla específica de producto tendrá prioridad sobre una regla de colección cuando activemos el motor de precios.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openCreateRule("PRODUCT")}
                        disabled={loadingCatalog}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-black px-4 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-40"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                        Producto
                      </button>
                      <button
                        type="button"
                        onClick={() => openCreateRule("COLLECTION")}
                        disabled={loadingCatalog}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-4 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-40"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                        Colección
                      </button>
                    </div>
                  </div>

                  {rules.length === 0 ? (
                    <div className="mt-4">
                      <EmptyState
                        title="Esta lista todavía no tiene reglas"
                        text="Agrega productos individuales o una colección completa y define el descuento correspondiente."
                      />
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                        {rules.map((rule) => (
                          <div
                            key={rule.id}
                            className="grid min-w-0 gap-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(100px,auto)_auto] 2xl:items-center"
                          >
                            <div className="min-w-0 sm:col-span-2 2xl:col-span-1">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] ${
                                  rule.scope_type === "PRODUCT"
                                    ? "bg-blue-50 text-blue-700"
                                    : "bg-violet-50 text-violet-700"
                                }`}
                              >
                                <CrmIcon name={rule.scope_type === "PRODUCT" ? "package" : "layers"} className="h-4 w-4" />
                                {rule.scope_type === "PRODUCT" ? "Producto" : "Colección"}
                              </span>
                              <p className="mt-2 break-words text-sm font-semibold text-neutral-900">
                                {selectedRuleLabel(rule)}
                              </p>
                              {rule.scope_type === "PRODUCT" && (
                                <p className="mt-0.5 truncate text-xs text-neutral-400">
                                  Precio base {money(rule.product_base_price)}
                                </p>
                              )}
                              {rule.scope_type === "COLLECTION" && rule.collection_brand_name && (
                                <p className="mt-0.5 truncate text-xs text-neutral-400">
                                  {rule.collection_brand_name}
                                </p>
                              )}
                            </div>

                            <div className={`rounded-xl border p-3 ${rule.is_active ? "border-emerald-100 bg-emerald-50" : "border-neutral-200 bg-neutral-50"}`}>
                              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-600">Descuento comercial</p>
                              <span className={`text-2xl font-semibold tabular-nums ${rule.is_active ? "text-emerald-700" : "text-neutral-700"}`}>
                                {discountLabel(rule)}
                              </span>
                              <span className="ml-1 text-[10px] text-neutral-400">
                                {rule.discount_type === "PERCENTAGE" ? "descuento" : "menos"}
                              </span>
                            </div>

                            <div className="flex flex-col items-start gap-3 sm:items-end">
                              <StatusBadge active={rule.is_active} />
                              <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => openEditRule(rule)}
                                title="Editar regla"
                                aria-label="Editar regla"
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 transition hover:bg-neutral-50"
                              >
                                <EditIcon className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => requestDeleteRule(rule)}
                                title="Eliminar regla"
                                aria-label="Eliminar regla"
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 text-red-500 transition hover:bg-red-50"
                              >
                                <DeleteIcon className="h-4 w-4" />
                              </button>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>}

                {detailTab === "users" && <div className="mt-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                        Usuarios asignados
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-neutral-900">
                        {assignedUsers.length} usuario(s)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUsersModalOpen(true)}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-4 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
                    >
                      <UserPlusIcon className="h-3.5 w-3.5" />
                      Gestionar usuarios
                    </button>
                  </div>

                  {assignedUsers.length === 0 ? (
                    <p className="mt-3 text-sm text-neutral-500">
                      Esta lista todavía no está asignada a ningún usuario.
                    </p>
                  ) : (
                    <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                      {assignedUsers.map((user) => (
                        <div
                          key={user.user_id}
                          className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3"
                        >
                          <p className="truncate text-sm font-semibold text-neutral-900">
                            {user.first_name} {user.last_name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-neutral-500">
                            {user.email}
                          </p>
                          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-400">
                            {user.role || "Usuario"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>}
              </>
            )}
          </section>
        </div>
      </div>

      <PriceListFormModal
        open={formModal.open}
        mode={formModal.mode}
        priceList={formModal.priceList}
        onClose={() =>
          setFormModal({ open: false, mode: "create", priceList: null })
        }
        onSaved={handleListSaved}
      />

      <PriceListRuleModal
        open={ruleModal.open}
        mode={ruleModal.mode}
        scope={ruleModal.scope}
        rule={ruleModal.rule}
        priceListId={selectedId}
        products={products}
        collections={collections}
        existingRules={rules}
        onClose={() =>
          setRuleModal({
            open: false,
            mode: "create",
            scope: "PRODUCT",
            rule: null,
          })
        }
        onSaved={handleRuleSaved}
      />

      <PriceListUsersModal
        open={usersModalOpen}
        priceList={selectedPriceList}
        assignedUsers={assignedUsers}
        onClose={() => setUsersModalOpen(false)}
        onSaved={handleUserAssignmentsSaved}
      />

      <ConfirmDialog
        open={confirm.open}
        title={
          confirm.type === "list"
            ? `Eliminar ${confirm.target?.name || "lista"}`
            : "Eliminar regla"
        }
        message={
          confirm.type === "list"
            ? "Esta acción eliminará también sus reglas. Si la lista está asignada a usuarios, el backend bloqueará la eliminación hasta que sea desasignada."
            : `Se eliminará la regla ${
                confirm.target ? selectedRuleLabel(confirm.target) : "seleccionada"
              } de esta lista.`
        }
        confirmLabel="Eliminar"
        danger
        loading={confirmLoading}
        onClose={() =>
          setConfirm({ open: false, type: "", target: null })
        }
        onConfirm={handleConfirmDelete}
      />
    </main>
  );
}
