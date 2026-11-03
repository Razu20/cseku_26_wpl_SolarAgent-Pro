
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { SiteImage } from './SiteImage';
import { FiColumns } from 'react-icons/fi';
import { useEffect, useState } from 'react';
import {
  getComparisonList,
  removeFromComparison,
  clearComparison,
  type ComparisonProduct,
} from '../lib/comparisonStore';
import { addToProjectCart } from '../lib/projectCart';

export interface ProductComparisonModalProps {
  onClose: () => void;
  onAddedToProject?: (product: any) => void;
}

export function ProductComparisonModal({ onClose, onAddedToProject }: ProductComparisonModalProps) {
  const [list, setList] = useState<ComparisonProduct[]>(getComparisonList());
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    function handleUpdate(e: any) {
      setList(e.detail || getComparisonList());
    }
    window.addEventListener('solaragent:compare-updated', handleUpdate);
    return () => window.removeEventListener('solaragent:compare-updated', handleUpdate);
  }, []);

  function handleRemove(id: string) {
    removeFromComparison(id);
  }

  function handleClear() {
    clearComparison();
  }

  function handleAdd(prod: ComparisonProduct) {
    addToProjectCart(prod, 1);
    setAddedIds((prev) => ({ ...prev, [prod.id]: true }));
    if (onAddedToProject) onAddedToProject(prod);
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [prod.id]: false }));
    }, 2000);
  }

  return (
    <L as="div" className="product-modal-backdrop" onClick={onClose}>
      <L as="div" className="comparison-modal-container" onClick={(e) => e.stopPropagation()}>
        <L as="div" className="comparison-header">
          <L as="div">
            <L as="span" className="eyebrow">Equipment Benchmarking</L>
            <L as="h2">Compare Renewable Energy Hardware</L>
            <L as="p">Side-by-side performance, warranty, pricing, and sizing metrics</L>
          </L>
          <L as="div" className="comparison-header-actions">
            {list.length > 0 && (
              <L as="button" type="button" className="secondary-button" onClick={handleClear}>
                Clear All
              </L>
            )}
            <L as="button" type="button" className="product-modal-close" onClick={onClose} aria-label="Close">
              ✕
            </L>
          </L>
        </L>

        {list.length === 0 ? (
          <L as="div" className="comparison-empty-state">
            <L as="span" className="empty-icon"><FiColumns aria-hidden="true" /></L>
            <L as="h3">No products selected for comparison</L>
            <L as="p">Use Compare beside an equipment item to add it here.</L>
            <L as="button" type="button" className="primary-button" onClick={onClose}>
              Browse Equipment Marketplace
            </L>
          </L>
        ) : (
          <L as="div" className="comparison-table-wrapper">
            <L as="table" className="comparison-table">
              <L as="thead">
                <L as="tr">
                  <L as="th" className="feature-label-col">Metric / Feature</L>
                  {list.map((prod) => (
                    <L as="th" key={prod.id} className="product-col">
                      <L as="div" className="compare-card-head">
                        <L as="button"
                          type="button"
                          className="compare-remove-btn"
                          title="Remove from comparison"
                          onClick={() => handleRemove(prod.id)}
                        >
                          ✕
                        </L>
                        <SiteImage src={prod.image || 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=400&auto=format&fit=crop&q=80'} alt={prod.name} />
                        <L as="h4">{prod.name}</L>
                        <L as="span" className="compare-brand-badge">{prod.company_name || prod.brand}</L>
                      </L>
                    </L>
                  ))}
                </L>
              </L>
              <L as="tbody">
                <L as="tr">
                  <L as="td">Category</L>
                  {list.map((p) => (
                    <L as="td" key={p.id}>
                      <L as="span" className="compare-tag">{p.category}</L>
                    </L>
                  ))}
                </L>

                <L as="tr">
                  <L as="td">Model</L>
                  {list.map((p) => (
                    <L as="td" key={p.id}>
                      <L as="strong">{p.model || '--'}</L>
                    </L>
                  ))}
                </L>

                <L as="tr">
                  <L as="td">Price (BDT)</L>
                  {list.map((p) => {
                    const price = Number(p.price || 0);
                    const discount = p.discountPrice ? Number(p.discountPrice) : null;
                    return (
                      <L as="td" key={p.id} className="price-cell">
                        {discount ? (
                          <>
                            <L as="strong" className="active-price">৳{discount.toLocaleString()}</L>
                            <L as="small" className="cut-price">৳{price.toLocaleString()}</L>
                          </>
                        ) : (
                          <L as="strong" className="active-price">৳{price.toLocaleString()}</L>
                        )}
                      </L>
                    );
                  })}
                </L>

                <L as="tr">
                  <L as="td">Rated Capacity</L>
                  {list.map((p) => (
                    <L as="td" key={p.id}>
                      {p.capacity ? `${p.capacity} ${p.capacityUnit || 'W'}` : '--'}
                    </L>
                  ))}
                </L>

                <L as="tr">
                  <L as="td">Efficiency</L>
                  {list.map((p) => (
                    <L as="td" key={p.id}>
                      {p.efficiency ? `${p.efficiency}%` : p.specifications?.efficiency || '--'}
                    </L>
                  ))}
                </L>

                <L as="tr">
                  <L as="td">Dimensions</L>
                  {list.map((p) => (
                    <L as="td" key={p.id}>{p.dimensions || p.specifications?.dimensions || '--'}</L>
                  ))}
                </L>

                <L as="tr">
                  <L as="td">Warranty</L>
                  {list.map((p) => (
                    <L as="td" key={p.id}>{p.warranty || 'Manufacturer standard warranty'}</L>
                  ))}
                </L>

                <L as="tr">
                  <L as="td">Stock & Availability</L>
                  {list.map((p) => (
                    <L as="td" key={p.id}>
                      {p.stock !== undefined && p.stock <= 0 ? (
                        <L as="span" className="stock-pill out-of-stock">Out of Stock</L>
                      ) : p.availability === 'pre_order' ? (
                        <L as="span" className="stock-pill pre-order">Pre-Order</L>
                      ) : (
                        <L as="span" className="stock-pill in-stock">✓ Available</L>
                      )}
                    </L>
                  ))}
                </L>

                <L as="tr">
                  <L as="td">Action</L>
                  {list.map((p) => (
                    <L as="td" key={p.id}>
                      <L as="button"
                        type="button"
                        className={`compare-add-btn ${addedIds[p.id] ? 'added' : ''}`}
                        onClick={() => handleAdd(p)}
                      >
                        {addedIds[p.id] ? '✓ Added' : '+ Add to Project'}
                      </L>
                    </L>
                  ))}
                </L>
              </L>
            </L>
          </L>
        )}
      </L>
    </L>
  );
}
