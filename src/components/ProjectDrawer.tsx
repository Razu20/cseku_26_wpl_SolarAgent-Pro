
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { SiteImage } from './SiteImage';
import { FiSun, FiWind, FiGitMerge, FiShoppingBag, FiTrash2, FiColumns, FiX, FiEdit2, FiCheck, FiPlus, FiMinus, FiArrowRight } from 'react-icons/fi';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getProjectCart, updateProjectCartQuantity, removeFromProjectCart, clearProjectCart, calculateProjectTotal, saveProjectCart, type ProjectCartState } from '../lib/projectCart';

export interface ProjectDrawerProps { isOpen: boolean; onClose: () => void; onOpenCompare?: () => void }
export function ProjectDrawer({ isOpen, onClose, onOpenCompare }: ProjectDrawerProps) {
  const router = useRouter();
  const [cart, setCart] = useState<ProjectCartState>(getProjectCart);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(cart.projectName);
  const panel = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const update = () => setCart(getProjectCart());
    window.addEventListener('solaragent:project-updated', update);
    return () => window.removeEventListener('solaragent:project-updated', update);
  }, []);
  useEffect(() => {
    if (!isOpen) return;
    setCart(getProjectCart()); setEditing(false);
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector('button')?.focus();
    const keyboard = (event: { key: string; shiftKey: boolean; preventDefault: () => void }) => {
      if (event.key === 'Escape') { event.preventDefault(); close.current(); }
      if (event.key !== 'Tab') return;
      const elements = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled)') || []);
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', keyboard);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', keyboard);
      if (previousFocus && 'focus' in previousFocus) (previousFocus as HTMLElement).focus();
    };
  }, [isOpen]);
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const money = (value: number) => `৳${Number(value).toLocaleString('en-BD')}`;
  function browse() { onClose(); router.push('/equipments'); }
  function proceed() { localStorage.setItem('solaragent.pending_project', JSON.stringify(cart)); onClose(); router.push('/customer'); }
  if (!isOpen) return null;
  return <L as="div" className="project-drawer-backdrop shop-drawer" onClick={onClose}>
    <L as="aside" ref={panel} className="project-drawer-panel" role="dialog" aria-modal="true" aria-labelledby="shop-drawer-title" onClick={event => event.stopPropagation()}>
      <L as="header" className="project-drawer-header"><L as="div"><L as="span" className="eyebrow">Your equipment list</L><L as="h2" id="shop-drawer-title">Build your project<L as="span">{count} {count === 1 ? 'item' : 'items'}</L></L></L><L as="button" type="button" className="project-modal-close" aria-label="Close equipment drawer" onClick={onClose}><FiX aria-hidden="true" /></L></L>
      <L as="div" className="shop-project-settings">
        {editing ? <L as="form" className="shop-project-name-form" onSubmit={event => { event.preventDefault(); saveProjectCart({ ...cart, projectName: title.trim() || 'My Renewable Project' }); setEditing(false); }}><L as="label" htmlFor="shop-project-name">Project name</L><L as="div"><L as="input" id="shop-project-name" maxLength={100} autoFocus value={title} onChange={event => setTitle(event.target.value)} /><L as="button" type="submit" aria-label="Save project name"><FiCheck aria-hidden="true" /></L></L></L> : <L as="button" className="shop-project-name" type="button" onClick={() => { setTitle(cart.projectName); setEditing(true); }}><L as="span"><L as="small">Project name</L><L as="strong">{cart.projectName}</L></L><FiEdit2 aria-label="Edit project name" /></L>}
        <L as="div" className="drawer-type-switcher"><L as="span" className="type-label">System type</L><L as="div" className="type-buttons" role="group" aria-label="Project system type">{([{ type: 'solar', label: 'Solar', Icon: FiSun }, { type: 'wind', label: 'Wind', Icon: FiWind }, { type: 'hybrid', label: 'Hybrid', Icon: FiGitMerge }] as const).map(({ type, label, Icon }) => <L as="button" type="button" key={type} aria-pressed={cart.projectType === type} className={cart.projectType === type ? 'active' : ''} onClick={() => saveProjectCart({ ...cart, projectType: type })}><Icon aria-hidden="true" />{label}</L>)}</L></L>
      </L>
      <L as="div" className="project-drawer-body">{cart.items.length === 0 ? <L as="div" className="drawer-empty-state"><FiShoppingBag aria-hidden="true" /><L as="h3">Start with your equipment.</L><L as="p">Add panels, inverters, batteries, or turbines to plan your system in one place.</L><L as="button" type="button" className="primary-button" onClick={browse}>Explore equipment<FiArrowRight aria-hidden="true" /></L></L> : <L as="div" className="drawer-items-list">{cart.items.map(({ product, quantity }) => {
        const price = Number(product.discountPrice || product.price);
        return <L as="article" className="shop-equipment-row" key={product.id}><SiteImage src={product.image} alt={product.name} className="drawer-item-thumb" width={64} height={64} /><L as="div" className="drawer-item-info"><L as="span" className="drawer-cat-badge">{product.company_name || product.brand || product.category}</L><L as="h3">{product.name}</L>{product.capacity && <L as="p">{product.capacity} {product.capacityUnit || 'W'}</L>}<L as="p">{money(price)} / {product.unit || 'unit'}</L></L><L as="button" type="button" className="drawer-remove-item" aria-label={`Remove ${product.name}`} onClick={() => removeFromProjectCart(product.id)}><FiTrash2 aria-hidden="true" /></L><L as="div" className="shop-row-bottom"><L as="div" className="drawer-qty-picker" role="group" aria-label={`Quantity for ${product.name}`}><L as="button" type="button" className="drawer-qty-btn" aria-label={`Decrease quantity of ${product.name}`} onClick={() => updateProjectCartQuantity(product.id, quantity - 1)}><FiMinus aria-hidden="true" /></L><L as="output" className="drawer-qty-num" aria-live="polite">{quantity}</L><L as="button" type="button" className="drawer-qty-btn" aria-label={`Increase quantity of ${product.name}`} onClick={() => updateProjectCartQuantity(product.id, quantity + 1)}><FiPlus aria-hidden="true" /></L></L><L as="strong">{money(price * quantity)}</L></L></L>;
      })}<L as="button" type="button" className="shop-continue" onClick={browse}>Add more equipment<FiPlus aria-hidden="true" /></L></L>}</L>
      {cart.items.length > 0 && <L as="footer" className="project-drawer-footer"><L as="div" className="shop-subtotal"><L as="span">Equipment subtotal</L><L as="strong" aria-live="polite">{money(calculateProjectTotal(cart.items))}</L></L><L as="p">Installation, delivery, and other project costs are calculated during planning.</L><L as="button" type="button" className="primary-button proceed-btn" onClick={proceed}>Continue to project plan<FiArrowRight aria-hidden="true" /></L><L as="div" className="shop-secondary-actions"><L as="button" type="button" onClick={clearProjectCart}><FiTrash2 aria-hidden="true" />Clear list</L>{onOpenCompare && <L as="button" type="button" onClick={onOpenCompare}><FiColumns aria-hidden="true" />Compare equipment</L>}</L></L>}
    </L>
  </L>;
}
