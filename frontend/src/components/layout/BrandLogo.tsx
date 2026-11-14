import { Leaf } from 'lucide-react'

export function BrandLogo() {
  return (
    <div className="brand-logo">
      <div className="brand-mark"><Leaf size={25} strokeWidth={2.1} /></div>
      <div>
        <strong>药安智检</strong>
        <span>药安智检 · 科技守护中药安全</span>
      </div>
    </div>
  )
}
