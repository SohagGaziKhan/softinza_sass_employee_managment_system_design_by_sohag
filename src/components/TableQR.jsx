import { useRef } from 'react'
import QRCodeCard from './QR.jsx'
import { Modal, money } from './ui.jsx'
import { printNode } from './print.js'
import { qrSvg } from '../lib/qr.js'
import { slug } from '../lib/util.js'
import { useStore } from '../state/StoreContext.jsx'

export const tableQrValue = (settings, table) => `${settings.qr.baseUrl}/qr?table=${encodeURIComponent(table.name)}&branch=${table.branchId}`

export function TableQrModal({ table, onClose }) {
  const { settings, branches } = useStore()
  if (!table) return null
  const branch = branches.find((b) => b.id === table.branchId)
  return (
    <Modal open onClose={onClose} title={`QR code · Table ${table.name}`}>
      <QRCodeCard value={tableQrValue(settings, table)} title={`${settings.name} · Table ${table.name}`} filename={`qr-${slug(settings.name)}-table-${slug(table.name)}`}
        lines={[branch?.name || '', branch?.address || settings.address, 'Scan to view the menu and order', settings.qr.showWifi ? `Optional Wi-Fi: ${settings.qr.wifiName}` : ''].filter(Boolean)} />
    </Modal>
  )
}

// all tables on one printable sheet
export function QrSheetModal({ tables, onClose }) {
  const { settings } = useStore()
  const ref = useRef(null)
  return (
    <Modal open onClose={onClose} wide title="Table QR codes" footer={<><button className="btn-ghost" onClick={onClose}>Close</button><button className="btn-primary" onClick={() => printNode(ref.current, 'Table QR codes')}>Print all</button></>}>
      <div ref={ref} className="grid gap-4 sm:grid-cols-2">
        {tables.map((t) => (
          <div key={t.id} className="rounded-xl p-3 text-center ring-1 ring-ink-100">
            <p className="font-bold">{settings.name}</p>
            <p className="text-2xl font-black">Table {t.name}</p>
            <div className="qr-box" dangerouslySetInnerHTML={{ __html: qrSvg(tableQrValue(settings, t)) }} />
            <p className="mt-1 text-xs text-ink-500">Scan to view the menu and order</p>
          </div>
        ))}
      </div>
    </Modal>
  )
}

export function BillQrModal({ orderId, onClose }) {
  const { orderById, settings } = useStore()
  const order = orderId ? orderById(orderId) : null
  if (!order) return null
  const value = `tableos://bill?restaurant=${encodeURIComponent(settings.name)}&order=${order.id}&table=${encodeURIComponent(order.table)}&total=${order.total}&due=${order.balance}`
  return (
    <Modal open onClose={onClose} title={`Bill QR · ${order.id}`}>
      <QRCodeCard value={value} title={`Bill ${order.id}`} filename={`bill-${order.id}`} lines={[`Table ${order.table}`, `Total ${money(order.total)}`, `Due ${money(order.balance)}`]} />
    </Modal>
  )
}
