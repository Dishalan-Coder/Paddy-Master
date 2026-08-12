import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Edit3,
  Eye,
  Leaf,
  PackageOpen,
  Plus,
  Trash2,
} from 'lucide-react';
import ProductForm from '../components/marketplace/ProductForm';
import ErrorAlert from '../components/common/ErrorAlert';
import Loader from '../components/common/Loader';
import useFetch from '../hooks/useFetch';
import productService from '../services/productService';
import { getApiErrorMessage } from '../utils/forms';
import {
  formatDate,
  formatDistrict,
  formatVariety,
} from '../utils/formatters';

const PRODUCT_STATUSES = ['active', 'sold', 'expired', 'removed'];

export default function MyProductsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    data: products,
    loading,
    error,
    refetch,
  } = useFetch(() => productService.getMy(), []);
  const [editingProduct, setEditingProduct] = useState(null);
  const [savingId, setSavingId] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const editId = searchParams.get('edit');
    if (!editId || !products?.length) return;
    const product = products.find((item) => item._id === editId);
    if (product) setEditingProduct(product);
  }, [products, searchParams]);

  const activeCount = useMemo(
    () => (products || []).filter((product) => product.status === 'active').length,
    [products],
  );

  const clearEditParam = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('edit');
    setSearchParams(nextParams, { replace: true });
  };

  const startEditing = (product) => {
    setEditingProduct(product);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('edit', product._id);
    setSearchParams(nextParams, { replace: true });
  };

  const stopEditing = () => {
    setEditingProduct(null);
    clearEditParam();
  };

  const updateListing = async (payload) => {
    if (!editingProduct) return;
    setSavingId(editingProduct._id);
    setActionError('');
    try {
      await productService.update(editingProduct._id, payload);
      await refetch();
      stopEditing();
    } catch (requestError) {
      setActionError(
        getApiErrorMessage(requestError, t('product.update_failed')),
      );
    } finally {
      setSavingId('');
    }
  };

  const updateStatus = async (product, status) => {
    if (product.status === status) return;
    setSavingId(product._id);
    setActionError('');
    try {
      await productService.update(product._id, { status });
      await refetch();
    } catch (requestError) {
      setActionError(
        getApiErrorMessage(requestError, t('product.status_update_failed')),
      );
    } finally {
      setSavingId('');
    }
  };

  const removeListing = async (product) => {
    if (
      !window.confirm(
        t('product.delete_confirm', { name: formatVariety(product.variety) }),
      )
    )
      return;

    setSavingId(product._id);
    setActionError('');
    try {
      await productService.delete(product._id);
      await refetch();
      if (editingProduct?._id === product._id) stopEditing();
    } catch (requestError) {
      setActionError(
        getApiErrorMessage(requestError, t('product.delete_failed')),
      );
    } finally {
      setSavingId('');
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="page-kicker">{t('pages.my_products.kicker')}</p>
          <h1 className="page-title">
            {t('pages.my_products.title', { count: products?.length || 0 })}
          </h1>
          <p className="page-copy">
            {t('pages.my_products.copy', { count: activeCount })}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/marketplace" className="btn-secondary inline-flex items-center gap-2">
            <Eye className="h-4 w-4" /> {t('marketplace')}
          </Link>
          <Link to="/products/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" /> {t('add_product')}
          </Link>
        </div>
      </div>

      <ErrorAlert
        message={error || actionError}
        onDismiss={() => setActionError('')}
      />

      {editingProduct && (
        <section className="rounded-[1.5rem] border border-emerald-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <p className="page-kicker">{t('pages.my_products.edit_kicker')}</p>
            <h2 className="text-xl font-black">
              {t('pages.my_products.edit_title', {
                name: formatVariety(editingProduct.variety),
              })}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {t('pages.my_products.image_note')}
            </p>
          </div>
          <ProductForm
            initialValues={editingProduct}
            isEditing
            showImageUpload={false}
            onSubmit={updateListing}
            loading={savingId === editingProduct._id}
            serverError={actionError}
            onDismissServerError={() => setActionError('')}
            submitLabel={t('pages.my_products.save_listing')}
            onCancel={stopEditing}
          />
        </section>
      )}

      {!products?.length ? (
        <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-white py-16 text-center">
          <PackageOpen className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-4 font-black">{t('pages.my_products.empty_title')}</h2>
          <p className="mt-1 text-sm text-slate-400">
            {t('pages.my_products.empty_copy')}
          </p>
          <Link to="/products/new" className="btn-primary mt-5 inline-flex">
            {t('add_product')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {products.map((product) => {
            const image = product.image_urls?.[0];
            const isSaving = savingId === product._id;
            return (
              <article
                key={product._id}
                className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm"
              >
                <div className="grid sm:grid-cols-[13rem_1fr]">
                  <div className="relative min-h-48 bg-gradient-to-br from-emerald-100 to-amber-50">
                    {image ? (
                      <img
                        src={image}
                        alt={product.variety}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 grid place-items-center">
                        <Leaf className="h-10 w-10 text-emerald-700/30" />
                      </div>
                    )}
                    {product.is_organic && (
                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-black text-emerald-700 shadow-sm">
                        {t('organic')}
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-black text-slate-950">
                          {formatVariety(product.variety)}
                        </h2>
                        <p className="mt-1 text-xs font-semibold text-slate-400">
                          {product.region || formatDistrict(product.district)}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black capitalize text-emerald-700">
                        {t(`statuses.${product.status}`, {
                          defaultValue: product.status,
                        })}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-bold text-slate-400">
                          {t('common.quantity')}
                        </p>
                        <p className="mt-1 font-black">
                          {product.quantity_kg} {t('common.kg')}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-bold text-slate-400">
                          {t('harvest_date')}
                        </p>
                        <p className="mt-1 font-black">
                          {formatDate(product.harvest_date)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-bold text-slate-400">
                          {t('common.status')}
                        </p>
                        <select
                          value={product.status || 'active'}
                          onChange={(event) =>
                            updateStatus(product, event.target.value)
                          }
                          disabled={isSaving}
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-black"
                        >
                          {PRODUCT_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {t(`statuses.${status}`, {
                                defaultValue: status,
                              })}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => startEditing(product)}
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-black text-white"
                      >
                        <Edit3 className="h-4 w-4" /> {t('edit')}
                      </button>
                      <Link
                        to={`/products/${product._id}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-black text-slate-600"
                      >
                        <Eye className="h-4 w-4" /> {t('common.show')}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeListing(product)}
                        disabled={isSaving}
                        className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-black text-red-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" /> {t('delete')}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
