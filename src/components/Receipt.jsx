import { useRef } from 'react'
import { Modal, money } from './ui.jsx'
import { fmtDateTime } from '../lib/util.js'
import { printNode } from './print.js'
import { useStore } from '../state/StoreContext.jsx'

export function Receipt({ order, settings, branch }) {
  return (
    <div className="receipt">
      <div className="text-center">
        <p className="text-base font-bold">{settings.name}</p>
        <p>{branch?.address || settings.address}</p>
        <p>{branch?.phone || settings.phone}</p>
      </div>
      <hr />
      <div className="receipt-row"><span>Order</span><span>{order.id}</span></div>
      <div className="receipt-row"><span>Table</span><span>{order.table}</span></div>
      <div className="receipt-row"><span>Date</span><span>{fmtDateTime(order.createdAt)}</span></div>
      <div className="receipt-row"><span>Type</span><span className="capitalize">{order.source.replace('-', ' ')}</span></div>
      <hr />
      {order.items.map((it, i) => (
        <div key={i} className="mb-1">
          <div className="receipt-row"><span>{it.qty} × {it.name}</span><span>{money(it.unit * it.qty)}</span></div>
          <div className="text-ink-500">@ {money(it.unit)} each</div>
          {it.opts.length > 0 && <div className="pl-3 text-ink-500">+ {it.opts.join(', ')}</div>}
          {it.note && <div className="pl-3 text-ink-500">Note: {it.note}</div>}
        </div>
      ))}
      <hr />
      <div className="receipt-row"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
      <div className="receipt-row"><span>Discount</span><span>−{money(order.discount)}</span></div>
      <div className="receipt-row"><span>Tax ({settings.taxRate}%)</span><span>{money(order.tax)}</span></div>
      <div className="receipt-row"><span>Service ({settings.serviceRate}%)</span><span>{money(order.service)}</span></div>
      <div className="receipt-row text-sm font-bold"><span>TOTAL</span><span>{money(order.total)}</span></div>
      <hr />
      {(order.payments || []).map((p) => (
        <div key={p.id} className="receipt-row"><span className="capitalize">Paid · {p.method}{p.shareLabel ? ` (${p.shareLabel})` : ''}</span><span>{money(p.amount)}</span></div>
      ))}
      <div className="receipt-row font-bold"><span>Balance due</span><span>{money(order.balance)}</span></div>
      <div className="receipt-row"><span>Payment status</span><span className="uppercase">{order.payment}</span></div>
      <hr />
      <p className="text-center">Thank you for dining with us!</p>
    </div>
  )
}

export function ReceiptModal({ orderId, onClose }) {
  const { orderById, settings, branches } = useStore()
  const ref = useRef(null)
  const order = orderId ? orderById(orderId) : null
  return (
    <Modal open={!!order} onClose={onClose} title="Receipt" footer={<><button className="btn-ghost" onClick={onClose}>Close</button><button className="btn-primary" onClick={() => printNode(ref.current, `Receipt ${orderId}`)}>Print receipt</button></>}>
      {order && <div ref={ref}><Receipt order={order} settings={settings} branch={branches.find((b) => b.id === order.branchId)} /></div>}
    </Modal>
  )
}
