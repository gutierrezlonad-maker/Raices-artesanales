// Registro e inicio de sesión con Supabase Auth; los datos de perfil se guardan en `profiles`.
// Este archivo sustituye a script.js solo en cuenta.html para no usar contraseñas en localStorage.

const supabaseCliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const CLAVE_CUENTAS = "cuentasRaices";
const CLAVE_SESION = "sesionRaices";

function mostrarMensajeCuenta(texto, error = false) {
  const mensaje = document.getElementById("mensajeCuenta");
  mensaje.textContent = texto;
  mensaje.classList.toggle("mensaje-error", error);
}

function obtenerPerfilLocal() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CUENTAS) || "[]");
  } catch {
    return [];
  }
}

function guardarPerfilLocal(perfil) {
  // Caché sin contraseña para que checkout y el historial local existentes sigan funcionando.
  const cuentas = obtenerPerfilLocal().filter(cuenta => cuenta.correo !== perfil.email);
  cuentas.push({
    nombre: perfil.full_name || "",
    correo: perfil.email,
    telefono: perfil.phone || "",
    direccion: perfil.address || "",
    ciudad: perfil.city || "",
    codigoPostal: perfil.postal_code || ""
  });
  localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(cuentas));
  localStorage.setItem(CLAVE_SESION, perfil.email);
}

async function guardarPerfilSupabase(user, datos = {}) {
  const { data: existente, error: errorLectura } = await supabaseCliente
    .from("profiles")
    .select("id, full_name, email, phone, address, city, postal_code")
    .eq("id", user.id)
    .maybeSingle();
  if (errorLectura) throw errorLectura;

  const metadata = user.user_metadata || {};
  const perfil = {
    id: user.id,
    full_name: datos.full_name ?? existente?.full_name ?? metadata.full_name ?? "",
    email: user.email,
    phone: datos.phone ?? existente?.phone ?? metadata.phone ?? "",
    address: datos.address ?? existente?.address ?? metadata.address ?? "",
    city: datos.city ?? existente?.city ?? metadata.city ?? "",
    postal_code: datos.postal_code ?? existente?.postal_code ?? metadata.postal_code ?? "",
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabaseCliente
    .from("profiles")
    .upsert(perfil, { onConflict: "id" })
    .select("id, full_name, email, phone, address, city, postal_code")
    .single();
  if (error) throw error;
  guardarPerfilLocal(data);
  return data;
}

function formatearFechaCuenta(fecha) {
  const valor = new Date(fecha);
  return Number.isNaN(valor.getTime())
    ? "Fecha no disponible"
    : valor.toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}

function mostrarPanelCuenta(perfil) {
  document.getElementById("formAcceso").hidden = true;
  document.getElementById("formRegistro").hidden = true;
  document.getElementById("panelCuenta").hidden = false;
  document.getElementById("cuentaNombre").textContent = perfil.full_name || "Cliente";
  document.getElementById("cuentaCorreo").textContent = perfil.email || "";
  document.getElementById("cuentaDireccion").textContent =
    `${perfil.address || ""}, ${perfil.city || ""}, C.P. ${perfil.postal_code || ""}`;

  let pedidos = [];
  try {
    pedidos = JSON.parse(localStorage.getItem("pedidosRaices") || "[]");
  } catch {
    pedidos = [];
  }
  pedidos = pedidos
    .filter(pedido => pedido.cuentaEmail === perfil.email
      || pedido.cliente?.correo?.trim().toLowerCase() === perfil.email?.toLowerCase())
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());

  const lista = document.getElementById("pedidosCuenta");
  lista.replaceChildren();
  if (pedidos.length === 0) {
    const vacio = document.createElement("p");
    vacio.textContent = "Todavía no tienes compras en tu historial.";
    lista.append(vacio);
    return;
  }

  const estados = ["Pedido confirmado", "Preparando pedido", "Enviado", "En reparto", "Entregado"];
  pedidos.forEach(pedido => {
    const fila = document.createElement("article");
    fila.className = "pedido-cuenta";
    const encabezado = document.createElement("div");
    encabezado.className = "pedido-cuenta-encabezado";
    const numero = document.createElement("h4");
    numero.textContent = `Pedido ${pedido.numero}`;
    const detalle = document.createElement("p");
    detalle.textContent = `${formatearFechaCuenta(pedido.fecha)} · Total: $${Number(pedido.total).toLocaleString("es-MX")}`;
    encabezado.append(numero, detalle);
    const estado = document.createElement("p");
    estado.className = "pedido-cuenta-estado";
    estado.textContent = `Estado: ${estados[pedido.estadoActual] || "Pedido registrado"}`;
    const productos = document.createElement("ul");
    productos.className = "pedido-cuenta-productos";
    (Array.isArray(pedido.items) ? pedido.items : []).forEach(item => {
      const li = document.createElement("li");
      li.textContent = item.nombre;
      productos.append(li);
    });
    const enlace = document.createElement("a");
    enlace.className = "btn-primario";
    enlace.href = `pedido.html?numero=${encodeURIComponent(pedido.numero)}`;
    enlace.textContent = "Ver seguimiento";
    fila.append(encabezado, estado, productos, enlace);
    lista.append(fila);
  });
}

function mostrarFormularioCuenta(tipo) {
  const registro = tipo === "registro";
  document.getElementById("formAcceso").hidden = registro;
  document.getElementById("formRegistro").hidden = !registro;
  document.getElementById("panelCuenta").hidden = true;
  mostrarMensajeCuenta("");
}

async function iniciarCuentaSupabase() {
  const formularioRegistro = document.getElementById("formRegistro");
  const formularioAcceso = document.getElementById("formAcceso");

  document.getElementById("mostrarRegistro").addEventListener("click", () => mostrarFormularioCuenta("registro"));
  document.getElementById("mostrarAcceso").addEventListener("click", () => mostrarFormularioCuenta("acceso"));
  document.getElementById("cerrarSesion").addEventListener("click", async () => {
    const { error } = await supabaseCliente.auth.signOut();
    if (error) {
      mostrarMensajeCuenta("No se pudo cerrar la sesión. Inténtalo de nuevo.", true);
      return;
    }
    localStorage.removeItem(CLAVE_SESION);
    mostrarFormularioCuenta("acceso");
    mostrarMensajeCuenta("Cerraste sesión en este navegador.");
  });

  formularioRegistro.addEventListener("submit", async event => {
    event.preventDefault();
    if (!formularioRegistro.reportValidity()) return;
    const datos = new FormData(formularioRegistro);
    const perfil = {
      full_name: String(datos.get("nombre")).trim(),
      phone: String(datos.get("telefono")).trim(),
      address: String(datos.get("direccion")).trim(),
      city: String(datos.get("ciudad")).trim(),
      postal_code: String(datos.get("codigoPostal")).trim()
    };
    const email = String(datos.get("correo")).trim().toLowerCase();
    const password = String(datos.get("contrasena"));
    const boton = formularioRegistro.querySelector("button[type='submit']");
    boton.disabled = true;
    mostrarMensajeCuenta("Creando tu cuenta...");

    try {
      const { data, error } = await supabaseCliente.auth.signUp({
        email,
        password,
        options: { data: { ...perfil } }
      });
      if (error) throw error;
      if (data.session && data.user) {
        const guardado = await guardarPerfilSupabase(data.user, perfil);
        formularioRegistro.reset();
        mostrarMensajeCuenta("Cuenta creada y datos guardados en la base de datos.");
        mostrarPanelCuenta(guardado);
      } else {
        mostrarMensajeCuenta("Revisa tu correo y confirma la cuenta. Después inicia sesión para completar el guardado del perfil.");
        mostrarFormularioCuenta("acceso");
      }
    } catch (error) {
      console.error("Error al registrar cuenta en Supabase:", error);
      mostrarMensajeCuenta("No se pudo crear la cuenta. Verifica la conexión y la configuración de Supabase; si el correo ya existe, inicia sesión.", true);
    } finally {
      boton.disabled = false;
    }
  });

  formularioAcceso.addEventListener("submit", async event => {
    event.preventDefault();
    if (!formularioAcceso.reportValidity()) return;
    const datos = new FormData(formularioAcceso);
    const email = String(datos.get("correo")).trim().toLowerCase();
    const password = String(datos.get("contrasena"));
    const boton = formularioAcceso.querySelector("button[type='submit']");
    boton.disabled = true;
    mostrarMensajeCuenta("Iniciando sesión...");

    try {
      const { data, error } = await supabaseCliente.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const perfil = await guardarPerfilSupabase(data.user);
      formularioAcceso.reset();
      mostrarMensajeCuenta("Sesión iniciada. Tu perfil está guardado en la base de datos.");
      mostrarPanelCuenta(perfil);
    } catch (error) {
      console.error("Error al iniciar sesión con Supabase:", error);
      mostrarMensajeCuenta("No se pudo iniciar sesión. Revisa el correo y la contraseña, y confirma tu correo si Supabase lo solicita.", true);
    } finally {
      boton.disabled = false;
    }
  });

  try {
    const { data, error } = await supabaseCliente.auth.getSession();
    if (error) throw error;
    if (data.session?.user) {
      const perfil = await guardarPerfilSupabase(data.session.user);
      mostrarPanelCuenta(perfil);
    } else {
      mostrarFormularioCuenta("acceso");
    }
  } catch (error) {
    console.error("No se pudo comprobar la sesión de Supabase:", error);
    mostrarFormularioCuenta("acceso");
    mostrarMensajeCuenta("No se pudo conectar con Supabase. Revisa la configuración y las políticas de la tabla profiles.", true);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const contador = document.getElementById("contador");
  if (contador) {
    try {
      contador.textContent = JSON.parse(localStorage.getItem("carrito") || "[]").length;
    } catch {
      contador.textContent = "0";
    }
  }
  iniciarCuentaSupabase();
});
