// Motor de alertas: severidad por color + Capacitor LocalNotifications / Web Notifications con fallback visual (ScreenOverlay).
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PALETA, fmtCOP } from './budgetEngine';

export const COLOR_SEVERIDAD = {
  rojo: PALETA.rojo,
  amarillo: PALETA.amarillo,
  azul: PALETA.azul,
  azulOscuro: PALETA.azulOscuro,
  verde: PALETA.verde,
};

const ORDEN = { rojo: 0, amarillo: 1, azulOscuro: 2, azul: 3, verde: 4 };
const CANAL_ID = 'pulso-alertas';
let canalCreado = false;
let notifSeq = 1;

async function asegurarCanalAndroid() {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android' || canalCreado) {
    return;
  }
  try {
    await LocalNotifications.createChannel({
      id: CANAL_ID,
      name: 'Alertas de PulsoFinanciero',
      description: 'Avisos de presupuesto, topes, ciclo y fondo de emergencia',
      importance: 4,
      visibility: 1,
    });
    canalCreado = true;
  } catch {
    // Si el canal ya existe o falla en alguna versión, continuamos sin bloquear.
  }
}

export function generarAlertas(res) {
  const a = [];
  const r = res.reparto;

  if (res.pctBebidas >= 100)
    a.push({
      id: 'beb-rojo',
      severidad: 'rojo',
      titulo: 'Tope de bebidas superado',
      mensaje: `Llevas ${Math.round(res.pctBebidas)}% del tope de ${fmtCOP(r.bebidas)}. Pausa las bebidas hasta el próximo cobro.`,
    });
  else if (res.pctBebidas >= 70)
    a.push({
      id: 'beb-amarillo',
      severidad: 'amarillo',
      titulo: 'Bebidas cerca del tope',
      mensaje: `Vas en ${Math.round(res.pctBebidas)}% del tope. Te quedan ${fmtCOP(r.bebidas - res.gastos.bebidas)}.`,
    });

  if (res.pctComida >= 100)
    a.push({
      id: 'com-rojo',
      severidad: 'rojo',
      titulo: 'Comida sobre lo presupuestado',
      mensaje: `Superaste los ${fmtCOP(r.comida)} de comida. Reordena el resto del ciclo.`,
    });
  else if (res.pctComida >= 70)
    a.push({
      id: 'com-amarillo',
      severidad: 'amarillo',
      titulo: 'Comida a ritmo alto',
      mensaje: `Ya usaste ${Math.round(res.pctComida)}% del presupuesto de comida.`,
    });

  if (res.ahorroFalta)
    a.push({
      id: 'ahorro-falta',
      severidad: 'rojo',
      titulo: 'Falta separar el ahorro',
      mensaje: `Aparta ${fmtCOP(res.reparto.ahorro)} de este cobro antes de seguir gastando.`,
    });

  if (res.estadoDiario === 'crisis')
    a.push({
      id: 'dia-rojo',
      severidad: 'rojo',
      titulo: 'Presupuesto diario en crisis',
      mensaje:
        res.restante <= 0
          ? 'Ya no queda margen en este ciclo.'
          : `Solo puedes gastar ${fmtCOP(Math.max(0, res.diario))} por día. Recorta lo no esencial.`,
    });
  else if (res.estadoDiario === 'termino_medio')
    a.push({
      id: 'dia-amarillo',
      severidad: 'amarillo',
      titulo: 'Margen en término medio',
      mensaje: `Tu ritmo diario bajó a ${fmtCOP(res.diario)}. Cuida los próximos días.`,
    });
  else
    a.push({
      id: 'dia-verde',
      severidad: 'verde',
      titulo: 'Buen margen',
      mensaje: `Puedes gastar ${fmtCOP(res.diario)} hoy y mantener el ciclo bajo control.`,
    });

  if (res.cicloVencido)
    a.push({
      id: 'ciclo-vencido',
      severidad: 'amarillo',
      titulo: 'Ciclo terminado',
      mensaje: 'Registra tu nuevo cobro para empezar otro ciclo.',
    });
  else
    a.push({
      id: 'ciclo-dias',
      severidad: 'azul',
      titulo: `Quedan ${res.diasRest} días de ciclo`,
      mensaje: `Llevas ${res.transcurridos} días. Seguimiento activo.`,
    });

  a.push({
    id: 'fondo',
    severidad: res.fondoPct >= 100 ? 'verde' : 'azulOscuro',
    titulo: res.fondoPct >= 100 ? 'Fondo de emergencia completo' : 'Fondo de emergencia en resguardo',
    mensaje: `${Math.round(res.fondoPct)}% de la meta (${fmtCOP(res.fondo)} de ${fmtCOP(res.meta)}).`,
  });

  return a.sort((x, y) => ORDEN[x.severidad] - ORDEN[y.severidad]);
}

export async function pedirPermiso() {
  if (Capacitor.isNativePlatform()) {
    try {
      const actual = await LocalNotifications.checkPermissions();
      if (actual.display === 'granted') {
        await asegurarCanalAndroid();
        return 'granted';
      }
      const solicitado = await LocalNotifications.requestPermissions();
      if (solicitado.display === 'granted') {
        await asegurarCanalAndroid();
        return 'granted';
      }
      return solicitado.display || 'denied';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof Notification === 'undefined') return 'unsupported';
  try {
    if (Notification.permission === 'granted') return 'granted';
    return await Notification.requestPermission();
  } catch {
    return 'unsupported';
  }
}

// Devuelve true (o una Promise<boolean>) si se mostró una notificación del sistema; false si hay que usar el fallback visual.
export async function notificar(alerta) {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') return false;
      await asegurarCanalAndroid();
      notifSeq = (notifSeq % 90000) + 1;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: notifSeq,
            title: alerta.titulo,
            body: alerta.mensaje,
            channelId: CANAL_ID,
            smallIcon: 'ic_stat_icon_config_sample',
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
    new Notification(alerta.titulo, { body: alerta.mensaje, tag: alerta.id });
    return true;
  } catch {
    return false;
  }
}
