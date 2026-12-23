// ─────────────────────────────────────────────────────────────────────────────
// Sesión del APu para las apps (OC, Contenedores, Generador, Inventario, Calculadora…)
//
// Usa la misma sesión de Firebase Authentication que el hub y Portería:
// proyecto alenpro-inventario, app con nombre 'inventario', misma apiKey, mismo dominio.
// Si la persona ya entró al APu en este navegador, la app abre sin pedir nada.
// Si no (por ejemplo, una app instalada en el celular), muestra el ingreso con usuario y PIN.
//
// Cada app importa esto ANTES de leer o escribir en la base, así:
//   import { iniciarApu } from "https://sgvalenpro-pixel.github.io/alenpro-hub/apu-sesion.js";
//   const { app, sesion } = await iniciarApu({ firebaseApp, firebaseAuth, firebaseDb, nombreApp: 'Órdenes de Compra' });
// donde firebaseApp/firebaseAuth/firebaseDb son los módulos de Firebase de la MISMA versión que usa la app.
//
// El PIN no está en el código: Firebase lo verifica en su servidor (cuenta <usuario>@apu.alenpro.co).
// La primera cuenta de cada usuario se crea al entrar al hub; aquí solo se inicia sesión.
// ─────────────────────────────────────────────────────────────────────────────

export const HUB_URL = 'https://sgvalenpro-pixel.github.io/alenpro-hub/';

export const FIREBASE_APU = {
  apiKey: "AIzaSyB7KbW_QX-ymuRxwNh9byx6hICLEUcRpKE",
  authDomain: "alenpro-inventario.firebaseapp.com",
  databaseURL: "https://alenpro-inventario-default-rtdb.firebaseio.com",
  projectId: "alenpro-inventario"
};

// Mismo listado que el hub (id y nombre). Si se agrega un usuario en el hub, agregarlo aquí.
export const USUARIOS_APU = [
  { id: 'admin',        nombre: 'ADMINISTRACION' },
  { id: 'calidad',      nombre: 'CALIDAD' },
  { id: 'samuel',       nombre: 'COMERCIAL' },
  { id: 'contabilidad', nombre: 'CONTABILIDAD' },
  { id: 'gerencia',     nombre: 'GERENCIA' },
  { id: 'logistica',    nombre: 'LOGISTICA' },
  { id: 'daniela',      nombre: 'PLANEACION' },
  { id: 'produccion',   nombre: 'PRODUCCIÓN' },
  { id: 'sst',          nombre: 'SISTEMA DE GESTIÓN SST' },
  { id: 'talento',      nombre: 'TALENTO HUMANO' }
];

const correoUsuario = id => `${id}@apu.alenpro.co`;
const claveDePin = pin => `APu-${pin}-alenpro`;
const HORAS_HUB = 12, HORAS_PORTERO = 14;   // iguales a las del hub y Portería
const CLAVE_TS = 'apu_auth_ts';

function esCuentaApu(user){ return !!(user && user.email && user.email.endsWith('@apu.alenpro.co')); }
function esPortero(user){ return !!(user && user.email && user.email.startsWith('portero.')); }

function sesionVencida(user){
  const desde = Number(localStorage.getItem(CLAVE_TS) || 0);
  const limite = (esPortero(user) ? HORAS_PORTERO : HORAS_HUB) * 3600 * 1000;
  return !desde || Date.now() - desde > limite;
}

function nombreDeSesion(user){
  if (!user) return '';
  const id = user.email.split('@')[0];
  const u = USUARIOS_APU.find(x => x.id === id);
  if (u) return u.nombre;
  if (esPortero(user)) return 'PORTERÍA';
  return id.toUpperCase();
}

function pintarIngreso(nombreApp){
  let caja = document.getElementById('apu-ingreso');
  if (caja) { caja.style.display = 'flex'; return caja; }
  const st = document.createElement('style');
  st.textContent = `
  #apu-ingreso{position:fixed;inset:0;z-index:99999;background:#fff;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111}
  #apu-ingreso .c{width:min(92vw,360px);text-align:center}
  #apu-ingreso .barra{height:6px;background:#F5C200;border-radius:3px;margin:0 auto 22px;width:64px}
  #apu-ingreso h1{font-size:22px;margin:0 0 4px}
  #apu-ingreso p{font-size:15px;color:#444;margin:0 0 18px}
  #apu-ingreso label{display:block;text-align:left;font-size:14px;margin:12px 0 6px;color:#111}
  #apu-ingreso select,#apu-ingreso input{width:100%;box-sizing:border-box;font-size:18px;padding:12px;border:2px solid #ddd;border-radius:10px;background:#fff;color:#111}
  #apu-ingreso input{letter-spacing:8px;text-align:center}
  #apu-ingreso select:focus,#apu-ingreso input:focus{border-color:#F5C200;outline:none}
  #apu-ingreso button{width:100%;margin-top:18px;font-size:17px;padding:13px;border:0;border-radius:10px;background:#F5C200;color:#111;cursor:pointer}
  #apu-ingreso button:disabled{opacity:.6}
  #apu-ingreso .err{min-height:20px;color:#111;font-size:14px;margin-top:12px}
  #apu-ingreso a{display:inline-block;margin-top:14px;font-size:14px;color:#111}`;
  document.head.appendChild(st);
  caja = document.createElement('div');
  caja.id = 'apu-ingreso';
  caja.innerHTML = `
    <form class="c" autocomplete="off">
      <div class="barra"></div>
      <h1>APu · ALEN+PRO</h1>
      <p></p>
      <label for="apu-usuario">Usuario</label>
      <select id="apu-usuario" required><option value="">— Seleccionar —</option>${
        USUARIOS_APU.map(u => `<option value="${u.id}">${u.nombre}</option>`).join('')}</select>
      <label for="apu-pin">PIN</label>
      <input id="apu-pin" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required>
      <button type="submit">Ingresar</button>
      <div class="err" role="alert"></div>
      <a href="${HUB_URL}">Abrir el APu</a>
    </form>`;
  caja.querySelector('p').textContent = `Ingresa con tu usuario del APu para abrir ${nombreApp}.`;
  document.body.appendChild(caja);
  return caja;
}

function ocultarIngreso(){
  const caja = document.getElementById('apu-ingreso');
  if (caja) caja.style.display = 'none';
}

// Espera hasta que haya una sesión válida del APu. Devuelve { app, auth, user, nombre }.
export async function iniciarApu({ firebaseApp, firebaseAuth, nombreApp = 'esta app' }){
  const { initializeApp, getApps } = firebaseApp;
  const { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } = firebaseAuth;
  const app = getApps().find(a => a.name === 'inventario') || initializeApp(FIREBASE_APU, 'inventario');
  const auth = getAuth(app);

  const salir = async () => { try { localStorage.removeItem(CLAVE_TS); } catch(e){} await signOut(auth).catch(()=>{}); };

  // Primer estado de la sesión
  let user = await new Promise(res => { const off = onAuthStateChanged(auth, u => { off(); res(u); }); });
  if (user && (!esCuentaApu(user) || sesionVencida(user))) { await salir(); user = null; }

  if (!user) {
    if (!document.body) await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
    const caja = pintarIngreso(nombreApp);
    const form = caja.querySelector('form'), err = caja.querySelector('.err'), btn = caja.querySelector('button');
    user = await new Promise(res => {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const id = caja.querySelector('#apu-usuario').value, pin = caja.querySelector('#apu-pin').value;
        if (!id) { err.textContent = 'Selecciona tu usuario.'; return; }
        if (!/^\d{4}$/.test(pin)) { err.textContent = 'Ingresa los 4 dígitos del PIN.'; return; }
        btn.disabled = true; err.textContent = '';
        try {
          localStorage.setItem(CLAVE_TS, String(Date.now()));
          const cred = await signInWithEmailAndPassword(auth, correoUsuario(id), claveDePin(pin));
          res(cred.user);
        } catch (e2) {
          localStorage.removeItem(CLAVE_TS);
          const c = e2 && e2.code;
          err.textContent = c === 'auth/too-many-requests' ? 'Demasiados intentos. Espera unos minutos.'
            : ['auth/invalid-credential','auth/wrong-password','auth/user-not-found','auth/invalid-login-credentials'].includes(c)
              ? 'PIN incorrecto. Si es tu primera vez con el APu nuevo, entra primero por el APu.'
              : 'No se pudo verificar el PIN. Revisa la conexión.';
          caja.querySelector('#apu-pin').value = '';
        } finally { btn.disabled = false; }
      };
    });
    ocultarIngreso();
  }

  // Si la sesión se cierra o vence mientras la app está abierta, se recarga y vuelve a pedir ingreso.
  onAuthStateChanged(auth, u => { if (!u) location.reload(); });
  setInterval(() => { if (sesionVencida(auth.currentUser)) salir(); }, 60 * 1000);

  return { app, auth, user, nombre: nombreDeSesion(user), salir };
}
