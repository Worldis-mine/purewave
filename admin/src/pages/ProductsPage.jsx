import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { StatusBadge } from '../components/StatusBadge';
import { useAdminData } from '../context/AdminDataContext';
import {
  getCategoryLabel,
  PRODUCT_CATEGORIES,
  resolveAdminImageUrl,
} from '../lib/constants';
import { formatCurrency } from '../lib/formatters';

const EMPTY_FORM = {
  productId: '',
  sku: '',
  name: '',
  category: 'water-purifiers',
  description: '',
  retailPrice: '',
  wholesalePrice: '',
  minBulkQty: '3',
  stock: '20',
  imageUrl: '',
  isActive: true,
  featured: false,
  popular: false,
};

export function ProductsPage() {
  const { products, dealerPricing, saveProduct, toggleProductActive, deleteProduct } =
    useAdminData();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (!q) return true;
      return [p.name, p.productId, p.sku, p.category]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [products, search, catFilter]);

  const openAdd = () => {
    setEditing(false);
    setForm({
      ...EMPTY_FORM,
      productId: `cal-prd-${Date.now().toString().slice(-4)}`,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (product) => {
    const dp = dealerPricing[product.productId] || {};
    setEditing(true);
    setForm({
      productId: product.productId,
      sku: product.sku || '',
      name: product.name || '',
      category: product.category || 'water-purifiers',
      description: product.description || '',
      retailPrice: String(product.retailPrice ?? ''),
      wholesalePrice: String(dp.wholesalePrice ?? ''),
      minBulkQty: String(dp.minBulkQty ?? product.minBulkQty ?? 1),
      stock: String(product.stock ?? 0),
      imageUrl: product.imageUrl || '',
      isActive: product.isActive !== false,
      featured: Boolean(product.featured),
      popular: Boolean(product.popular),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    const retail = Number(form.retailPrice);
    const wholesale = Number(form.wholesalePrice);
    if (!form.productId.trim() || !form.name.trim()) {
      setFormError('Product ID and Name are required.');
      return;
    }
    if (!Number.isFinite(retail) || retail <= 0) {
      setFormError('Enter a valid retail price.');
      return;
    }
    if (!Number.isFinite(wholesale) || wholesale <= 0 || wholesale >= retail) {
      setFormError('Wholesale price must be greater than 0 and lower than retail price.');
      return;
    }

    setSaving(true);
    try {
      await saveProduct(
        {
          ...form,
          productId: form.productId.trim(),
          sku: form.sku.trim(),
          name: form.name.trim(),
          description: form.description.trim(),
          retailPrice: retail,
          wholesalePrice: wholesale,
          minBulkQty: Math.max(1, Number(form.minBulkQty || 1)),
          stock: Math.max(0, Number(form.stock || 0)),
          imageUrl: form.imageUrl.trim() || `local:${form.productId.trim()}`,
        },
        editing
      );
      setModalOpen(false);
    } catch (err) {
      setFormError(err?.message || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" from products and dealerPricing?`)) {
      return;
    }
    await deleteProduct(product.productId);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Product Catalog</h1>
          <p className="text-sm text-slate-500">
            Saves public specs to <code>products</code> and wholesale tiers separately to{' '}
            <code>dealerPricing</code>.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID, SKU..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-sky-500 focus:bg-white"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
        >
          <option value="all">All Categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-400">
              No products in Firestore yet. Run{' '}
              <code>node firebase/seed/seedProducts.mjs</code> or click Add Product.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Retail</th>
                  <th className="px-4 py-3">Wholesale / MOQ</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((product) => {
                  const dp = dealerPricing[product.productId] || {};
                  const imgSrc = resolveAdminImageUrl(product.imageUrl, product.productId);
                  return (
                    <tr key={product.productId} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={imgSrc}
                            alt={product.name}
                            onError={(e) => {
                              e.currentTarget.style.opacity = '0.2';
                            }}
                            className="h-11 w-11 rounded-lg border border-slate-200 bg-slate-50 object-contain"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{product.name}</p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {product.productId} · {product.sku || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {getCategoryLabel(product.category)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(product.retailPrice)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-teal-700">
                          {dp.wholesalePrice ? formatCurrency(dp.wholesalePrice) : '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          MOQ {dp.minBulkQty || product.minBulkQty || 1}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {product.stock ?? 0}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() =>
                            toggleProductActive(product.productId, product.isActive === false)
                          }
                        >
                          <StatusBadge
                            status={product.isActive !== false ? 'approved' : 'inactive'}
                            label={product.isActive !== false ? 'Active' : 'Hidden'}
                          />
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEdit(product)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-sky-700"
                            title="Edit"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(product)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl"
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              {formError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Product ID">
                  <input
                    value={form.productId}
                    disabled={editing}
                    onChange={(e) => setForm((p) => ({ ...p, productId: e.target.value }))}
                    className="input-base disabled:bg-slate-100"
                    required
                  />
                </Field>
                <Field label="SKU">
                  <input
                    value={form.sku}
                    onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                    className="input-base"
                    placeholder="PW-PUR-013"
                  />
                </Field>
              </div>

              <Field label="Product Name">
                <input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="input-base"
                  required
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category">
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="input-base"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Stock Qty">
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                    className="input-base"
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Retail Price (₹)">
                  <input
                    type="number"
                    min="1"
                    value={form.retailPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, retailPrice: e.target.value }))
                    }
                    className="input-base"
                    required
                  />
                </Field>
                <Field label="Wholesale (₹)">
                  <input
                    type="number"
                    min="1"
                    value={form.wholesalePrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, wholesalePrice: e.target.value }))
                    }
                    className="input-base"
                    required
                  />
                </Field>
                <Field label="Min Bulk (MOQ)">
                  <input
                    type="number"
                    min="1"
                    value={form.minBulkQty}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, minBulkQty: e.target.value }))
                    }
                    className="input-base"
                    required
                  />
                </Field>
              </div>

              <Field label="Image URL (Cloudinary HTTPS or local:<id>)">
                <input
                  value={form.imageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="input-base"
                  placeholder="https://res.cloudinary.com/... or local:cal-pur-01"
                />
              </Field>

              <Field label="Description">
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="input-base"
                />
              </Field>

              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, featured: e.target.checked }))
                    }
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.popular}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, popular: e.target.checked }))
                    }
                  />
                  Popular
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, isActive: e.target.checked }))
                    }
                  />
                  Active in Mobile App
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}
