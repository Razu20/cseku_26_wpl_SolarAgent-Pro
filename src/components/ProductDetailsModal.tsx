
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { SiteImage } from './SiteImage';
import { useState } from 'react';
import { addToProjectCart } from '../lib/projectCart';
import { addToComparison } from '../lib/comparisonStore';

export interface ProductDetailsModalProps {
  product: any;
  onClose: () => void;
  onAddedToProject?: (product: any, qty: number) => void;
  onAddedToCompare?: () => void;
}

export function ProductDetailsModal({
  product,
  onClose,
  onAddedToProject,
  onAddedToCompare,
}: ProductDetailsModalProps) {
  const [selectedImage, setSelectedImage] = useState<string>(
    product.image || (product.galleryImages && product.galleryImages[0]) || ''
  );
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);

  if (!product) return null;

  const gallery: string[] = [
    product.image,
    ...(Array.isArray(product.galleryImages) ? product.galleryImages : []),
    ...(Array.isArray(product.gallery_images) ? product.gallery_images : []),
  ].filter(Boolean);

  // deduplicate images
  const uniqueGallery = Array.from(new Set(gallery));

  const price = Number(product.price || product.regularPrice || 0);
  const discountPrice = product.discountPrice || product.discount_price ? Number(product.discountPrice || product.discount_price) : null;
  const isOutOfStock = (product.stock !== undefined && product.stock <= 0) || product.availability === 'out_of_stock';
  const isPreOrder = product.availability === 'pre_order';
  const displayCompany = product.company_name || product.brand || 'Certified Brand';

  const specs = typeof product.specifications === 'object' && product.specifications !== null ? product.specifications : {};

  function handleAdd() {
    if (isOutOfStock) return;
    addToProjectCart(product, quantity);
    setAddedNotice(true);
    if (onAddedToProject) onAddedToProject(product, quantity);
    setTimeout(() => setAddedNotice(false), 2000);
  }

  function handleCompare() {
    const res = addToComparison(product);
    if (res.added) {
      setCompareNotice('Added to equipment comparison!');
      if (onAddedToCompare) onAddedToCompare();
    } else {
      setCompareNotice(res.reason || 'Already in comparison');
    }
    setTimeout(() => setCompareNotice(null), 2500);
  }

  return (
    <L as="div" className="product-modal-backdrop" onClick={onClose}>
      <L as="div" className="product-modal-container" onClick={(e) => e.stopPropagation()}>
        <L as="button" className="product-modal-close" onClick={onClose} aria-label="Close modal">
          ✕
        </L>

        <L as="div" className="product-modal-grid">
          {/* Left Column: Visuals & Gallery */}
          <L as="div" className="modal-gallery-column">
            <L as="div" className="main-image-viewport">
              <SiteImage
                src={selectedImage || product.image || 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80'}
                alt={product.name}
              />
              {product.featured && <L as="span" className="modal-featured-badge">★ Featured</L>}
            </L>

            {uniqueGallery.length > 1 && (
              <L as="div" className="gallery-thumbnail-strip">
                {uniqueGallery.map((img, i) => (
                  <L as="button"
                    key={i}
                    type="button"
                    className={`thumb-btn ${selectedImage === img ? 'active' : ''}`}
                    onClick={() => setSelectedImage(img)}
                  >
                    <SiteImage src={img} alt={`Thumbnail ${i + 1}`} />
                  </L>
                ))}
              </L>
            )}

            <L as="div" className="modal-trust-box">
              <L as="div" className="trust-item">
                <L as="span" className="trust-icon">🛡️</L>
                <L as="div">
                  <L as="strong">Warranty Coverage</L>
                  <L as="p">{product.warranty || 'Manufacturer guaranteed 5-25 years performance'}</L>
                </L>
              </L>
              <L as="div" className="trust-item">
                <L as="span" className="trust-icon">⚙️</L>
                <L as="div">
                  <L as="strong">Pre-commission Tested</L>
                  <L as="p">Certified for grid interconnection & SREDA compliance</L>
                </L>
              </L>
            </L>
          </L>

          {/* Right Column: Information, Specs & Actions */}
          <L as="div" className="modal-info-column">
            <L as="div" className="modal-meta-top">
              <L as="span" className="modal-category-tag">{product.category}</L>
              <L as="span" className="modal-sku-tag">SKU: {product.sku || 'SA-PRO-01'}</L>
            </L>

            <L as="h1" className="modal-product-title">{product.name}</L>

            <L as="div" className="modal-brand-model-row">
              <L as="div" className="company-badge-pill">
                <L as="span" className="label">Brand:</L>
                <L as="strong">{displayCompany}</L>
              </L>
              {product.model && (
                <L as="div" className="model-badge-pill">
                  <L as="span" className="label">Model:</L>
                  <L as="strong">{product.model}</L>
                </L>
              )}
            </L>

            {/* Pricing block */}
            <L as="div" className="modal-pricing-block">
              <L as="div" className="price-digits">
                {discountPrice ? (
                  <>
                    <L as="span" className="main-price">৳{discountPrice.toLocaleString()}</L>
                    <L as="span" className="struck-price">৳{price.toLocaleString()}</L>
                    <L as="span" className="discount-tag">Save ৳{(price - discountPrice).toLocaleString()}</L>
                  </>
                ) : (
                  <L as="span" className="main-price">৳{price.toLocaleString()}</L>
                )}
                <L as="span" className="unit-text">/{product.unit || 'unit'} (BDT)</L>
              </L>

              <L as="div" className="stock-status-wrapper">
                {isOutOfStock ? (
                  <L as="span" className="status-badge out-of-stock">✕ Out of Stock</L>
                ) : isPreOrder ? (
                  <L as="span" className="status-badge pre-order">⏳ Available for Pre-order</L>
                ) : (
                  <L as="span" className="status-badge in-stock">
                    ✓ Available (In Stock: {product.stock ?? 'Available'})
                  </L>
                )}
              </L>
            </L>

            {/* Capacity highlight */}
            {product.capacity && (
              <L as="div" className="modal-capacity-callout">
                <L as="span" className="capacity-label">Rated Capacity / Power:</L>
                <L as="strong" className="capacity-value">
                  {product.capacity} {product.capacityUnit || 'W'}
                </L>
                {product.efficiency && (
                  <L as="span" className="efficiency-pill">Efficiency: {product.efficiency}%</L>
                )}
              </L>
            )}

            {/* Description */}
            {product.description && (
              <L as="div" className="modal-section-desc">
                <L as="h4">Description & Overview</L>
                <L as="p">{product.description}</L>
              </L>
            )}

            {/* Technical Specifications */}
            <L as="div" className="modal-section-specs">
              <L as="h4">Technical Specifications</L>
              <L as="div" className="specs-table-grid">
                {product.dimensions && (
                  <L as="div" className="spec-row">
                    <L as="span" className="spec-name">Dimensions</L>
                    <L as="span" className="spec-val">{product.dimensions}</L>
                  </L>
                )}
                {product.efficiency && (
                  <L as="div" className="spec-row">
                    <L as="span" className="spec-name">Efficiency</L>
                    <L as="span" className="spec-val">{product.efficiency}%</L>
                  </L>
                )}
                {Object.entries(specs).map(([key, val]) => (
                  <L as="div" key={key} className="spec-row">
                    <L as="span" className="spec-name">{key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())}</L>
                    <L as="span" className="spec-val">{String(val)}</L>
                  </L>
                ))}
              </L>
            </L>

            {/* Add to Project & Quantity */}
            <L as="div" className="modal-action-bar">
              <L as="div" className="qty-picker">
                <L as="button"
                  type="button"
                  className="qty-btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  -
                </L>
                <L as="span" className="qty-value">{quantity}</L>
                <L as="button"
                  type="button"
                  className="qty-btn"
                  onClick={() => setQuantity((q) => q + 1)}
                >
                  +
                </L>
              </L>

              <L as="button"
                type="button"
                className={`modal-add-btn ${addedNotice ? 'added' : ''}`}
                disabled={isOutOfStock}
                onClick={handleAdd}
              >
                {addedNotice ? '✓ Added to Project!' : isOutOfStock ? 'Currently Unavailable' : `+ Add ${quantity > 1 ? `${quantity} Items ` : ''}to Project`}
              </L>

              <L as="button"
                type="button"
                className="modal-compare-btn"
                onClick={handleCompare}
                title="Add to Comparison"
              >
                ⚖ Compare
              </L>
            </L>

            {compareNotice && <L as="div" className="modal-alert-notice">{compareNotice}</L>}
          </L>
        </L>
      </L>
    </L>
  );
}
