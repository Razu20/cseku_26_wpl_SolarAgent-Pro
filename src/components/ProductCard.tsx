
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { SiteImage } from './SiteImage';
import { FiZap, FiColumns } from 'react-icons/fi';
import { useState } from 'react';
import { addToProjectCart } from '../lib/projectCart';
import { addToComparison, getComparisonList } from '../lib/comparisonStore';

export interface ProductCardProps {
  product: {
    id: string;
    sku: string;
    name: string;
    brand?: string;
    company_name?: string;
    model?: string;
    category: string;
    price: number;
    discountPrice?: number | null;
    capacity?: number | null;
    capacityUnit?: string | null;
    image?: string;
    stock?: number;
    availability?: string;
    warranty?: string;
    specifications?: any;
    unit?: string;
    featured?: boolean;
    description?: string;
  };
  onViewDetails: (product: any) => void;
  onAddedToProject?: (product: any) => void;
  onAddedToCompare?: () => void;
}

export function ProductCard({ product, onViewDetails, onAddedToProject, onAddedToCompare }: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);
  const [compareMessage, setCompareMessage] = useState<string | null>(null);

  const price = Number(product.price || 0);
  const discountPrice = product.discountPrice ? Number(product.discountPrice) : null;
  const isOutOfStock = (product.stock !== undefined && product.stock <= 0) || product.availability === 'out_of_stock';
  const isPreOrder = product.availability === 'pre_order';
  const displayCompany = product.company_name || product.brand || 'Certified Partner';

  function handleAdd(e: React.MouseEvent) {
    e.stopPropagation();
    if (isOutOfStock) return;
    addToProjectCart(product, 1);
    setJustAdded(true);
    if (onAddedToProject) onAddedToProject(product);
    setTimeout(() => setJustAdded(false), 1600);
  }

  function handleCompare(e: React.MouseEvent) {
    e.stopPropagation();
    const result = addToComparison(product);
    if (result.added) {
      setCompareMessage('Added to compare');
      if (onAddedToCompare) onAddedToCompare();
    } else {
      setCompareMessage(result.reason || 'Already in compare');
    }
    setTimeout(() => setCompareMessage(null), 2000);
  }

  // Fallback image based on category
  const defaultImage = product.category.toLowerCase().includes('panel') || product.category.toLowerCase().includes('solar')
    ? 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=600&auto=format&fit=crop&q=80'
    : product.category.toLowerCase().includes('wind') || product.category.toLowerCase().includes('turbine')
    ? 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=600&auto=format&fit=crop&q=80'
    : product.category.toLowerCase().includes('battery')
    ? 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&auto=format&fit=crop&q=80'
    : product.category.toLowerCase().includes('inverter')
    ? 'https://images.unsplash.com/photo-1620714223084-8fcacc6dfd8d?w=600&auto=format&fit=crop&q=80'
    : 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80';

  const imageUrl = product.image || defaultImage;

  return (
    <L as="div" className="product-marketplace-card" onClick={() => onViewDetails(product)}>
      <L as="div" className="product-card-media">
        <SiteImage src={imageUrl} alt={product.name} loading="lazy" />
        <L as="div" className="product-card-badges">
          <L as="span" className="badge category-badge">{product.category}</L>
          {product.featured && <L as="span" className="badge featured-badge">★ Featured</L>}
          {discountPrice && <L as="span" className="badge discount-badge">Offer</L>}
        </L>
        <L as="button"
          className="compare-quick-btn"
          title="Compare this product"
          onClick={handleCompare}
          type="button"
        >
          <FiColumns aria-hidden="true" />
        </L>
        {compareMessage && <L as="div" className="compare-toast-pill">{compareMessage}</L>}
      </L>

      <L as="div" className="product-card-body">
        <L as="div" className="product-card-brand-row">
          <L as="span" className="brand-label">{displayCompany}</L>
          {product.model && <L as="span" className="model-label">Model: {product.model}</L>}
        </L>

        <L as="h3" className="product-card-title" title={product.name}>
          {product.name}
        </L>

        {/* Short specification line */}
        <L as="div" className="product-card-spec-line">
          {product.capacity && (
            <L as="span" className="spec-item">
              <FiZap aria-hidden="true" /> {product.capacity} {product.capacityUnit || 'W'}
            </L>
          )}
          {product.specifications?.efficiency && (
            <L as="span" className="spec-item">η {product.specifications.efficiency}</L>
          )}
          {product.specifications?.technology && (
            <L as="span" className="spec-item">{product.specifications.technology}</L>
          )}
        </L>

        <L as="div" className="product-card-pricing-row">
          <L as="div" className="price-block">
            {discountPrice ? (
              <>
                <L as="span" className="current-price">৳{discountPrice.toLocaleString()}</L>
                <L as="span" className="original-price">৳{price.toLocaleString()}</L>
              </>
            ) : (
              <L as="span" className="current-price">৳{price.toLocaleString()}</L>
            )}
            <L as="small" className="unit-label">/{product.unit || 'unit'}</L>
          </L>

          <L as="div" className="availability-block">
            {isOutOfStock ? (
              <L as="span" className="stock-pill out-of-stock">Out of Stock</L>
            ) : isPreOrder ? (
              <L as="span" className="stock-pill pre-order">Pre-Order</L>
            ) : (
              <L as="span" className="stock-pill in-stock">● In Stock</L>
            )}
          </L>
        </L>

        <L as="div" className="product-card-actions" onClick={(e) => e.stopPropagation()}>
          <L as="button"
            type="button"
            className="card-btn details-btn"
            onClick={() => onViewDetails(product)}
          >
            View Details
          </L>
          <L as="button"
            type="button"
            className={`card-btn add-btn ${justAdded ? 'added' : ''}`}
            disabled={isOutOfStock}
            onClick={handleAdd}
          >
            {justAdded ? '✓ Added!' : isOutOfStock ? 'Unavailable' : '+ Add to Project'}
          </L>
        </L>
      </L>
    </L>
  );
}
