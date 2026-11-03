
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { FiArrowRight, FiChevronRight, FiColumns, FiMinus, FiPlus, FiShield, FiCheck } from 'react-icons/fi';
import { SiteImage } from '../components/SiteImage';
import { ProductComparisonModal } from '../components/ProductComparisonModal';
import { api } from '../lib/api';
import { addToProjectCart } from '../lib/projectCart';
import { addToComparison } from '../lib/comparisonStore';

function readableKey(key: string) {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/^./, value => value.toUpperCase());
}
function readableValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(readableValue).join(', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object' && value !== null) return Object.entries(value).map(([key, item]) => `${readableKey(key)}: ${readableValue(item)}`).join(' · ');
  return String(value ?? '');
}
const formatPrice = (value: unknown) => `৳${Number(value || 0).toLocaleString('en-BD')}`;

export function ProductDetailsPage({ id }: { id: string }) {
  const [product, setProduct] = useState<any | null>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState('');
  const [comparison, setComparison] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setProduct(null); setRelated([]); setQuantity(1); setNotice(''); setComparison(false);
    api<{ product: any; related: any[] }>(`/products/${encodeURIComponent(id)}`)
      .then(data => { if (active) { setProduct(data.product); setRelated(data.related || []); setSelectedImage(data.product?.image || ''); } })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Please try again.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, attempt]);

  if (loading) return <L as="section" className="public-container product-detail-state" role="status"><L as="span" className="public-eyebrow">Equipment details</L><L as="p">Loading equipment…</L></L>;
  if (error || !product) return <L as="section" className="public-container product-detail-state"><L as="h1">Unable to load this equipment.</L><L as="p" role="alert">{error || 'This product is currently unavailable.'}</L><L as="div" className="product-state-actions"><L as="button" type="button" className="public-button" onClick={() => setAttempt(attempt + 1)}>Try again</L><Link href="/equipments" className="public-text-link">Back to equipment</Link></L></L>;

  const images = Array.from(new Set<string>([product.image, ...(Array.isArray(product.galleryImages) ? product.galleryImages : []), ...(Array.isArray(product.gallery_images) ? product.gallery_images : [])].filter((image): image is string => typeof image === 'string' && Boolean(image.trim()))));
  const regularPrice = Number(product.price ?? product.regularPrice ?? 0);
  const discount = Number(product.discountPrice ?? product.discount_price);
  const discountPrice = Number.isFinite(discount) && discount > 0 && discount < regularPrice ? discount : null;
  const price = discountPrice ?? regularPrice;
  const preOrder = product.availability === 'pre_order';
  const stock = product.stock != null && Number.isFinite(Number(product.stock)) ? Number(product.stock) : null;
  const unavailable = product.availability === 'out_of_stock' || (!preOrder && stock !== null && stock <= 0);
  const maxQuantity = !preOrder && stock !== null && stock > 0 ? Math.floor(stock) : null;
  const stockLabel = unavailable ? 'Out of stock' : preOrder ? 'Available to pre-order' : stock !== null ? `${stock} in stock` : product.availability === 'in_stock' ? 'In stock' : 'Check availability';
  const brand = product.company_name || product.company?.name || product.brand;
  const capacity = product.capacity ?? product.wattage;
  const capacityUnit = product.capacityUnit || product.capacity_unit || 'W';
  let extraSpecs: Record<string, unknown> = {};
  if (product.specifications && typeof product.specifications === 'object' && !Array.isArray(product.specifications)) extraSpecs = product.specifications;
  else if (typeof product.specifications === 'string') {
    try { const parsed = JSON.parse(product.specifications); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) extraSpecs = parsed; } catch { extraSpecs = { Details: product.specifications }; }
  }
  const specificationEntries: [string, unknown][] = [['Model', product.model], ['Rated capacity', capacity != null ? `${capacity} ${capacityUnit}` : null], ['Efficiency', product.efficiency != null ? `${product.efficiency}%` : null], ['Dimensions', product.dimensions], ['SKU', product.sku], ...Object.entries(extraSpecs).map(([key, value]) => [readableKey(key), value] as [string, unknown])];
  const seen = new Set<string>();
  const specifications = specificationEntries.filter(([label, value]) => {
    if (value == null || value === '') return false;
    const key = label.toLowerCase().replace(/\s/g, '');
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });

  function add() {
    if (unavailable) return;
    addToProjectCart({ ...product, price: regularPrice, discountPrice }, quantity);
    setNotice(`${quantity} ${quantity === 1 ? 'item' : 'items'} added to your project.`);
  }
  function compare() {
    const result = addToComparison({ ...product, price: regularPrice, discountPrice });
    setNotice(result.added ? 'Added to equipment comparison.' : result.reason || 'Already in comparison.');
    setComparison(true);
  }

  return <L as="article" className="public-container product-page">
    <L as="nav" className="product-breadcrumbs" aria-label="Breadcrumb"><Link href="/equipments">Equipment</Link><FiChevronRight aria-hidden="true" /><Link href={`/equipments?category=${encodeURIComponent(product.category || '')}`}>{product.category || 'Catalog'}</Link><FiChevronRight aria-hidden="true" /><L as="span" aria-current="page">{product.name}</L></L>
    <L as="section" className="product-overview-layout" aria-labelledby="product-title">
      <L as="div" className="product-gallery"><L as="div" className="product-main-image"><SiteImage src={selectedImage || images[0]} alt={product.name} width={640} height={480} fetchPriority="high" /></L>{images.length > 1 && <L as="div" className="product-thumbnails" role="group" aria-label="Product images">{images.map((image, i) => <L as="button" key={image} type="button" onClick={() => setSelectedImage(image)} aria-label={`View product image ${i + 1}`} aria-pressed={(selectedImage || images[0]) === image}><SiteImage src={image} alt="" width={52} height={52} /></L>)}</L>}</L>
      <L as="div" className="product-summary"><L as="span" className="public-eyebrow">{product.category}</L><L as="h1" id="product-title">{product.name}</L><L as="p" className="product-identifiers">{[brand, product.model].filter(Boolean).join(' · ')}</L>
        <L as="div" className="product-price-line"><L as="div"><L as="strong">{formatPrice(price)}</L>{discountPrice !== null && <L as="del">{formatPrice(regularPrice)}</L>}<L as="span"> / {product.unit || 'unit'}</L></L><L as="span" className={`product-availability${unavailable ? ' is-unavailable' : ''}`}>{!unavailable && <FiCheck aria-hidden="true" />}{stockLabel}</L></L>
        {(capacity != null || product.efficiency != null) && <L as="dl" className="product-key-facts">{capacity != null && <L as="div"><L as="dt">Rated capacity</L><L as="dd">{capacity} {capacityUnit}</L></L>}{product.efficiency != null && <L as="div"><L as="dt">Efficiency</L><L as="dd">{product.efficiency}%</L></L>}</L>}
        <L as="div" className="product-purchase"><L as="div" className="product-quantity" role="group" aria-label="Quantity"><L as="button" type="button" aria-label="Decrease quantity" onClick={() => setQuantity(value => Math.max(1, value - 1))} disabled={unavailable || quantity <= 1}><FiMinus aria-hidden="true" /></L><L as="output" aria-live="polite" aria-label="Selected quantity">{quantity}</L><L as="button" type="button" aria-label="Increase quantity" onClick={() => setQuantity(value => value + 1)} disabled={unavailable || (maxQuantity !== null && quantity >= maxQuantity)}><FiPlus aria-hidden="true" /></L></L><L as="button" type="button" className="public-button product-add-button" onClick={add} disabled={unavailable}><FiPlus aria-hidden="true" />{unavailable ? 'Unavailable' : preOrder ? 'Add pre-order to project' : 'Add to project'}</L></L>
        <L as="div" className="product-secondary-actions"><L as="button" type="button" onClick={compare}><FiColumns aria-hidden="true" />Compare equipment</L><Link href="/contact">Ask about this product <FiArrowRight aria-hidden="true" /></Link></L>
        <L as="p" className="product-action-notice" role="status">{notice}</L>
        <L as="p" className="product-order-note">Add equipment to your project list, then review your configuration before ordering.</L>
      </L>
    </L>
    <L as="div" className="product-information"><L as="section" aria-labelledby="overview-title"><L as="h2" id="overview-title">Overview</L><L as="p">{product.description || 'A detailed description is not available for this equipment yet.'}</L><L as="details" className="product-warranty"><L as="summary"><FiShield aria-hidden="true" />Warranty & project fit<FiPlus aria-hidden="true" /></L><L as="p">{product.warranty || 'Warranty details are not listed. Confirm coverage with the team before ordering.'}</L><L as="p">Review the specifications against your system requirements before confirming your equipment.</L></L></L><L as="section" aria-labelledby="specifications-title"><L as="h2" id="specifications-title">Technical specifications</L>{specifications.length ? <L as="dl" className="product-specifications">{specifications.map(([label, value]) => <L as="div" key={label}><L as="dt">{label}</L><L as="dd">{readableValue(value)}</L></L>)}</L> : <L as="p">Specifications have not been listed yet. Contact us for product details.</L>}</L></L>
    {related.length > 0 && <L as="section" className="product-related" aria-labelledby="related-title"><L as="div" className="product-related-heading"><L as="h2" id="related-title">Similar equipment</L><Link href={`/equipments?category=${encodeURIComponent(product.category || '')}`}>Browse category <FiArrowRight aria-hidden="true" /></Link></L><L as="div" className="product-related-list">{related.map(item => <Link key={item.id} href={`/products/${item.id}`}><SiteImage src={item.image} alt="" width={56} height={56} loading="lazy" /><L as="div"><L as="h3">{item.name}</L><L as="p">{item.brand || item.company_name || item.category}</L></L><L as="strong">{formatPrice(item.discountPrice ?? item.discount_price ?? item.price ?? item.regularPrice)}</L><FiArrowRight aria-hidden="true" /></Link>)}</L></L>}
    {comparison && <ProductComparisonModal onClose={() => setComparison(false)} />}
  </L>;
}
