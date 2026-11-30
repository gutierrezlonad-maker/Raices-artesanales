const productosCatalogo = [
  {
    clave: "001",
    nombre: "Sombrero Vueltiao",
    imagen: "Top Style Colombian Vueltiao Hat, Sombrero Colombiano, Sombrero Vueltiado Colores 2025.jpg",
    alt: "Sombrero Vueltiao colombiano"
  },
  {
    clave: "002",
    nombre: "Jarrón de Vidrio Murrina",
    imagen: "Page non trouvée - Photos Daily Magazine _ Discover inspiration & beautiful images every day.jpg",
    alt: "Jarrón de vidrio decorado"
  },
  {
    clave: "003",
    nombre: "Muñeca Tradicional",
    imagen: "Mercado Libre.jpg",
    alt: "Muñeca tradicional mexicana"
  },
  {
    clave: "004",
    nombre: "Tocado Tradicional Andino",
    imagen: "🇲🇦 Sabniya Headdress Scarf , Headband amazigh Ait Atta.jpg",
    alt: "Tocado textil tradicional"
  },
  {
    clave: "005",
    nombre: "Figura Samurái en Papel",
    imagen: "kirigami samurai.jpg",
    alt: "Figura samurái de papel"
  },
  {
    clave: "006",
    nombre: "Máscara Tradicional Chhau",
    imagen: "Explore Indian Art & Antiques From Phillips Antiques_ Latest Arrivals.jpg",
    alt: "Máscara tradicional de India"
  },
  {
    clave: "007",
    nombre: "Molcajete Tallado en Piedra",
    imagen: "Molcajete-Antonela.jpg",
    alt: "Molcajete tallado en piedra"
  },
  {
    clave: "008",
    nombre: "Alebrije Mexicano",
    imagen: "Handmade Ceramic Figurine, 'Aqua Pucara Bull' (Peru) - Overstock - 13574156.jpg",
    alt: "Figura artesanal de animal decorada"
  }
];

const carritoGuardado = JSON.parse(localStorage.getItem("carrito")) || [];
let carrito = carritoGuardado.map(item => {
  const producto = productosCatalogo.find(catalogoItem =>
    catalogoItem.clave === item.clave || catalogoItem.nombre === item.nombre
  );

  return producto
    ? {
        ...producto,
        ...item,
        clave: item.clave || producto.clave,
        imagen: item.imagen || producto.imagen,
        alt: item.alt || producto.alt
      }
    : item;
});

if (carrito.length > 0) {
  localStorage.setItem("carrito", JSON.stringify(carrito));
}

/* NOTIFICACIÓN FLOTANTE */
function mostrarToast(mensaje) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = mensaje;
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.classList.add("mostrar");
  window.clearTimeout(toast.timeoutNotificacion);
  toast.timeoutNotificacion = window.setTimeout(() => {
    toast.classList.remove("mostrar");
  }, 3200);
}

/* STOCK: piezas disponibles por clave. Solo se llena si Supabase responde;
   si no responde, el catálogo funciona igual y la base de datos revisa al comprar. */
const stockCatalogo = {};
const STOCK_POCAS_PIEZAS = 5;

function marcarStockEnTarjeta(tarjeta) {
  const clave = tarjeta.dataset.clave;
  const piezas = stockCatalogo[clave];
  if (!Number.isInteger(piezas)) return;
  const boton = tarjeta.querySelector(".producto-info button");
  const precio = tarjeta.querySelector(".producto-precio");
  tarjeta.querySelectorAll(".aviso-stock").forEach(el => el.remove());

  if (piezas <= 0) {
    tarjeta.classList.add("producto-agotado");
    if (boton) {
      boton.disabled = true;
      boton.textContent = "Agotado";
          }
  }
  if (piezas <= STOCK_POCAS_PIEZAS && precio) {
    const aviso = document.createElement("span");
    aviso.className = piezas <= 0 ? "aviso-stock agotado" : "aviso-stock";
    aviso.textContent = piezas <= 0 ? "Agotado por el momento" : `¡Quedan solo ${piezas}!`;
    precio.insertAdjacentElement("afterend", aviso);
  }
}

async function cargarStockCatalogo() {
  const tarjetas = document.querySelectorAll(".producto-card[data-clave]");
  if (tarjetas.length === 0) return;
  const sb = obtenerSupabase();
  if (!sb) return;
  try {
    const { data, error } = await sb.from("productos").select("clave, stock");
    if (error || !Array.isArray(data)) return;
    data.forEach(p => {
      if (Number.isInteger(p.stock)) stockCatalogo[p.clave] = p.stock;
    });
  } catch (error) {
    return;
  }
  tarjetas.forEach(marcarStockEnTarjeta);
}

/* AGREGAR AL CARRITO */
function agregarCarrito(nombre, precio, clave) {
  const piezas = stockCatalogo[clave];
  if (Number.isInteger(piezas)) {
    const enCarrito = carrito.filter(item => item.clave === clave).length;
    if (piezas <= 0) {
      mostrarToast(`"${nombre}" está agotado por el momento`);
      return;
    }
    if (enCarrito >= piezas) {
      mostrarToast(`Ya tienes en tu carrito todas las piezas disponibles de "${nombre}" (${piezas})`);
      return;
    }
  }
  const producto = productosCatalogo.find(item => item.clave === clave);
  carrito.push(producto ? { ...producto, nombre, precio } : { nombre, precio, clave });
  localStorage.setItem("carrito", JSON.stringify(carrito));
  actualizarContador();
  mostrarToast(`✅ "${nombre}" agregado al carrito`);
}

/* CONTADOR */
function actualizarContador() {
  const contador = document.getElementById("contador");
  if (contador) {
    contador.textContent = carrito.length;
  }
}

/* MOSTRAR CARRITO */
function mostrarCarrito() {
  const lista = document.getElementById("listaCarrito");
  if (!lista) return;

  lista.innerHTML = "";
  let total = 0;

  if (carrito.length === 0) {
    lista.innerHTML = `
      <div class="carrito-vacio">
        <span aria-hidden="true">🛍️</span>
        <p>Tu carrito está vacío.</p>
        <a href="catalogo.html" class="btn-accion btn-morado">Explorar catálogo</a>
      </div>
    `;
  }

  carrito.forEach((producto, index) => {
    const fila = document.createElement("div");
    const detalles = document.createElement("div");
    const nombre = document.createElement("strong");
    const clave = document.createElement("small");
    const precio = document.createElement("span");
    const eliminar = document.createElement("button");

    fila.className = "item-carrito";
    detalles.className = "item-carrito-detalles";
    nombre.textContent = producto.nombre;
    clave.className = "item-carrito-clave";
    clave.textContent = `Clave: ${producto.clave || "sin asignar"}`;
    precio.className = "item-carrito-precio";
    precio.textContent = `$${producto.precio}`;
    eliminar.type = "button";
    eliminar.textContent = "Eliminar";
    eliminar.addEventListener("click", () => eliminarProducto(index));

    fila.append(crearImagenProducto(producto, "item-carrito-foto"), detalles, eliminar);
    detalles.append(nombre, clave, precio);
    lista.append(fila);
    total += producto.precio;
  });

  const totalElemento = document.getElementById("total");
  if (totalElemento) {
    if (carrito.length >= 3) {
      const descuento = Math.round(total * 0.10);
      totalElemento.innerHTML = `Subtotal: $${total} — <span class="descuento-total">Descuento 10% (-$${descuento})</span><br>Total Final: $${total - descuento}`;
    } else {
      totalElemento.innerHTML = `Total a pagar: $${total}`;
    }
  }
}

/* ELIMINAR Y VACIAR */
function eliminarProducto(index) {
  carrito.splice(index, 1);
  localStorage.setItem("carrito", JSON.stringify(carrito));
  mostrarCarrito();
  actualizarContador();
}

function vaciarCarrito() {
  carrito = [];
  localStorage.removeItem("carrito");
  mostrarCarrito();
  actualizarContador();
}

/* RESUMEN DE COMPRA */
function mostrarResumenCompra() {
  const resumen = document.getElementById("resumenCompra");
  if (!resumen) return;

  resumen.replaceChildren();
  let total = 0;

  carrito.forEach(item => {
    const fila = document.createElement("div");
    const detalles = document.createElement("div");
    const texto = document.createElement("div");
    const nombre = document.createElement("span");
    const clave = document.createElement("small");
    const precio = document.createElement("strong");

    fila.className = "articulo-resumen";
    detalles.className = "articulo-resumen-detalles";
    texto.className = "articulo-resumen-texto";
    nombre.textContent = item.nombre;
    clave.className = "articulo-resumen-clave";
    clave.textContent = `Clave: ${item.clave || "sin asignar"}`;
    precio.textContent = `$${item.precio}`;
    texto.append(nombre, clave);
    detalles.append(crearImagenProducto(item, "articulo-resumen-foto"), texto);
    fila.append(detalles, precio);
    resumen.append(fila);
    total += item.precio;
  });

  if (carrito.length === 0) {
    const mensajeVacio = document.createElement("p");
    mensajeVacio.className = "resumen-vacio";
    mensajeVacio.textContent = "Aún no hay artículos en tu pedido.";
    resumen.append(mensajeVacio);
  }

  const totalCompra = document.getElementById("totalCompra");
  if (totalCompra) {
    const final = carrito.length >= 3 ? Math.round(total * 0.9) : total;
    totalCompra.textContent = `Total a pagar: $${final}`;
  }
}

function crearImagenProducto(producto, className) {
  if (!producto.imagen) {
    const placeholder = document.createElement("span");
    placeholder.className = `${className} foto-producto-placeholder`;
    placeholder.textContent = "🖼️";
    placeholder.setAttribute("aria-label", `Imagen no disponible para ${producto.nombre}`);
    return placeholder;
  }

  const imagen = document.createElement("img");
  imagen.className = className;
  imagen.src = producto.imagen;
  imagen.alt = producto.alt || producto.nombre;
  imagen.addEventListener("error", () => {
    const placeholder = document.createElement("span");
    placeholder.className = `${className} foto-producto-placeholder`;
    placeholder.textContent = "🖼️";
    placeholder.setAttribute("aria-label", `Imagen no disponible para ${producto.nombre}`);
    imagen.replaceWith(placeholder);
  });
  return imagen;
}

function formatearFecha(fecha) {
  // Postgres devuelve microsegundos (.123456); el navegador solo necesita milisegundos
  const texto = typeof fecha === "string" ? fecha.replace(/(\.\d{3})\d+/, "$1") : fecha;
  const valor = new Date(texto);
  if (Number.isNaN(valor.getTime())) return "Fecha no disponible";

  return valor.toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function obtenerMensajeValidacion(campo) {
  const validez = campo.validity;
  if (validez.customError) return campo.validationMessage;
  if (validez.valueMissing) return "Este campo es obligatorio.";
  if (campo.type === "tel" && campo.value.trim()) {
    const soloFormatoTelefono = /^[0-9+()\s-]+$/.test(campo.value);
    const cantidadDigitos = (campo.value.match(/[0-9]/g) || []).length;
    if (!soloFormatoTelefono || cantidadDigitos < 10) {
      return "Escribe un teléfono con al menos 10 dígitos; puedes usar espacios, +, paréntesis o guiones.";
    }
  }
  if (validez.typeMismatch && campo.type === "email") {
    return "Escribe un correo válido, por ejemplo nombre@dominio.com.";
  }
  if (validez.tooShort) {
    return `Escribe al menos ${campo.minLength} caracteres.`;
  }
  if (validez.patternMismatch) {
    if (campo.id === "codigoPostal" || campo.id === "codigoPostalRegistro") {
      return "El código postal debe contener 5 números.";
    }
    if (campo.id === "numeroTarjeta") {
      return "Usa solo números o espacios, entre 13 y 23 caracteres (dato de demostración).";
    }
    if (campo.id === "vencimientoTarjeta") {
      return "Escribe el vencimiento como MM/AA, por ejemplo 08/28.";
    }
    if (campo.id === "codigoTarjeta") {
      return "Escribe 3 o 4 números (dato de demostración).";
    }
    return "Revisa el formato indicado para este campo.";
  }
  if (validez.badInput) return "Escribe un valor válido.";
  return "";
}

function mostrarEstadoValidacion(campo, forzar = false) {
  const mensaje = campo.parentElement.querySelector(`[data-validacion-para="${campo.id}"]`);
  const debeValidar = forzar || campo.dataset.validacionTocada === "true";
  if (!debeValidar || campo.disabled) {
    campo.classList.remove("campo-invalido", "campo-valido");
    campo.removeAttribute("aria-invalid");
    if (mensaje) mensaje.textContent = "";
    return campo.validity.valid;
  }

  const error = obtenerMensajeValidacion(campo);
  campo.classList.toggle("campo-invalido", Boolean(error));
  campo.classList.toggle("campo-valido", !error && Boolean(campo.value.trim()));
  campo.setAttribute("aria-invalid", error ? "true" : "false");
  if (mensaje) {
    mensaje.textContent = error || (campo.value.trim() ? "Correcto." : "");
    mensaje.classList.toggle("mensaje-error", Boolean(error));
    mensaje.classList.toggle("mensaje-correcto", !error && Boolean(campo.value.trim()));
  }
  return !error;
}

function mostrarErrorValidacion(campo, texto) {
  campo.setCustomValidity(texto);
  campo.dataset.validacionTocada = "true";
  mostrarEstadoValidacion(campo, true);
}

function inicializarValidacionFormularios() {
  document.querySelectorAll("form").forEach((formulario, indiceFormulario) => {
    const campos = Array.from(formulario.querySelectorAll("input[required], textarea[required], select[required]"));
    if (campos.length === 0) return;

    if (!formulario.id) formulario.id = `form-validacion-${indiceFormulario + 1}`;
    formulario.noValidate = true;
    campos.forEach((campo, indiceCampo) => {
      if (!campo.id) campo.id = `campo-validacion-${formulario.id}-${indiceCampo + 1}`;
      const mensaje = document.createElement("small");
      mensaje.className = "mensaje-validacion";
      mensaje.dataset.validacionPara = campo.id;
      mensaje.id = `${campo.id}-mensaje-validacion`;
      campo.insertAdjacentElement("afterend", mensaje);
      campo.setAttribute("aria-describedby", mensaje.id);

      campo.addEventListener("input", () => {
        campo.setCustomValidity("");
        campo.dataset.validacionTocada = "true";
        mostrarEstadoValidacion(campo);
      });
      campo.addEventListener("change", () => {
        campo.dataset.validacionTocada = "true";
        mostrarEstadoValidacion(campo);
      });
      campo.addEventListener("blur", () => {
        campo.dataset.validacionTocada = "true";
        mostrarEstadoValidacion(campo);
      });
    });

    formulario.addEventListener("submit", event => {
      const camposInvalidos = campos.filter(campo => !mostrarEstadoValidacion(campo, true));
      if (camposInvalidos.length === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      camposInvalidos[0].focus();
    }, true);

    formulario.addEventListener("reset", () => {
      window.setTimeout(() => {
        campos.forEach(campo => {
          campo.setCustomValidity("");
          delete campo.dataset.validacionTocada;
          mostrarEstadoValidacion(campo);
        });
      });
    });
  });
}

/* ===== CONEXIÓN CON SUPABASE ===== */
const MENSAJE_SIN_CONFIGURAR =
  "La tienda todavía no está conectada a la base de datos. Falta completar el archivo supabase-config.js.";
let clienteSupabase = null;

function obtenerSupabase() {
  if (clienteSupabase) return clienteSupabase;
  if (typeof window.supabase === "undefined"
    || typeof SUPABASE_URL === "undefined"
    || typeof SUPABASE_ANON_KEY === "undefined"
    || SUPABASE_URL.includes("TU-PROYECTO")
    || SUPABASE_ANON_KEY.includes("TU-LLAVE")) {
    return null;
  }
  clienteSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return clienteSupabase;
}

/* Devuelve los datos del cliente con sesión iniciada, o null si no hay sesión */
async function obtenerCuentaActiva() {
  const sb = obtenerSupabase();
  if (!sb) return null;

  const { data: sesion } = await sb.auth.getSession();
  const usuario = sesion?.session?.user;
  if (!usuario) return null;

  const { data, error } = await sb
    .from("usuarios")
    .select("*")
    .eq("id", usuario.id)
    .maybeSingle();
  if (error || !data) return null;

  return {
    id: data.id,
    nombre: data.nombre || "",
    correo: data.correo,
    telefono: data.telefono || "",
    direccion: data.direccion || "",
    ciudad: data.ciudad || "",
    estado: data.estado || "",
    pais: data.pais || "",
    codigoPostal: data.codigo_postal || ""
  };
}

async function cargarPedidosCuenta(usuarioId) {
  const sb = obtenerSupabase();
  // El filtro por cliente es necesario: una cuenta de administradora puede ver todos los pedidos
  const { data, error } = await sb
    .from("pedidos")
    .select("numero, creado_en, total, estado_actual, detalle_pedido(producto_clave, cantidad, productos(nombre))")
    .eq("usuario_id", usuarioId)
    .order("creado_en", { ascending: false });
  if (error) throw error;
  return data || [];
}

function mostrarAvisoInicioSesion(contenedor) {
  const texto = document.createElement("p");
  const enlace = document.createElement("a");
  texto.textContent = "Para confirmar tu pedido necesitas iniciar sesión o crear una cuenta. ";
  enlace.className = "btn-primario";
  enlace.href = "cuenta.html";
  enlace.textContent = "Ir a mi cuenta";
  contenedor.classList.add("error-compra");
  contenedor.replaceChildren(texto, enlace);
}

function inicializarCuenta() {
  const formularioRegistro = document.getElementById("formRegistro");
  const formularioAcceso = document.getElementById("formAcceso");
  const panelCuenta = document.getElementById("panelCuenta");
  const formularioRecuperar = document.getElementById("formRecuperar");
  const formularioNuevaClave = document.getElementById("formNuevaClave");
  if (!formularioRegistro || !formularioAcceso || !panelCuenta || !formularioRecuperar || !formularioNuevaClave) return;

  const mensaje = document.getElementById("mensajeCuenta");
  const mostrarMensaje = texto => {
    mensaje.textContent = texto;
  };
  const mostrarPanel = async cuenta => {
    formularioAcceso.hidden = true;
    formularioRegistro.hidden = true;
    formularioRecuperar.hidden = true;
    formularioNuevaClave.hidden = true;
    panelCuenta.hidden = false;
    document.getElementById("cuentaNombre").textContent = cuenta.nombre;
    document.getElementById("cuentaCorreo").textContent = cuenta.correo;
    document.getElementById("cuentaDireccion").textContent = cuenta.direccion
      ? [cuenta.direccion, cuenta.ciudad, cuenta.estado, cuenta.pais, cuenta.codigoPostal ? `C.P. ${cuenta.codigoPostal}` : ""].filter(Boolean).join(", ")
      : "Todavía no has guardado una dirección.";

    // Botón al panel: solo aparece si la cuenta está en la tabla admins (la base de datos lo confirma)
    const enlaceAdmin = document.getElementById("enlaceAdmin");
    if (enlaceAdmin) {
      enlaceAdmin.hidden = true;
      try {
        const sbAdmin = obtenerSupabase();
        const { data: esAdmin } = sbAdmin ? await sbAdmin.rpc("es_admin") : { data: false };
        enlaceAdmin.hidden = esAdmin !== true;
      } catch (error) {
        enlaceAdmin.hidden = true;
      }
    }

    const listaPedidos = document.getElementById("pedidosCuenta");
    listaPedidos.replaceChildren();

    let pedidosCuenta = [];
    try {
      pedidosCuenta = await cargarPedidosCuenta(cuenta.id);
    } catch (error) {
      const fallo = document.createElement("p");
      fallo.textContent = "No pudimos cargar tu historial de compras. Inténtalo de nuevo más tarde.";
      listaPedidos.append(fallo);
      return;
    }

    if (pedidosCuenta.length === 0) {
      const vacio = document.createElement("p");
      vacio.textContent = "Todavía no tienes compras en tu historial.";
      listaPedidos.append(vacio);
      return;
    }

    const estadosPedido = ["Pedido confirmado", "Preparando pedido", "Enviado", "En reparto", "Entregado"];
    pedidosCuenta.forEach(pedido => {
      const fila = document.createElement("article");
      const encabezado = document.createElement("div");
      const numero = document.createElement("h4");
      const detalle = document.createElement("p");
      const estado = document.createElement("p");
      const productos = document.createElement("ul");
      const enlace = document.createElement("a");
      fila.className = "pedido-cuenta";
      encabezado.className = "pedido-cuenta-encabezado";
      numero.textContent = `Pedido ${pedido.numero}`;
      detalle.textContent = `${formatearFecha(pedido.creado_en)} · Total: $${Number(pedido.total).toLocaleString("es-MX")}`;
      const indiceEstado = Number.isInteger(pedido.estado_actual) ? pedido.estado_actual : 0;
      estado.className = "pedido-cuenta-estado";
      estado.textContent = `Estado: ${estadosPedido[indiceEstado] || "Pedido registrado"}`;
      productos.className = "pedido-cuenta-productos";
      (Array.isArray(pedido.detalle_pedido) ? pedido.detalle_pedido : []).forEach(articulo => {
        const producto = document.createElement("li");
        const nombreProducto = articulo.productos?.nombre || `Producto ${articulo.producto_clave}`;
        producto.textContent = articulo.cantidad > 1 ? `${nombreProducto} × ${articulo.cantidad}` : nombreProducto;
        productos.append(producto);
      });
      enlace.className = "btn-primario";
      enlace.href = `pedido.html?numero=${encodeURIComponent(pedido.numero)}`;
      enlace.textContent = "Ver seguimiento";
      encabezado.append(numero, detalle);
      fila.append(encabezado, estado, productos, enlace);
      listaPedidos.append(fila);
    });
  };
  const mostrarFormulario = tipo => {
    formularioAcceso.hidden = tipo !== "acceso";
    formularioRegistro.hidden = tipo !== "registro";
    formularioRecuperar.hidden = tipo !== "recuperar";
    formularioNuevaClave.hidden = tipo !== "nuevaClave";
    panelCuenta.hidden = true;
    mostrarMensaje("");
  };

  document.getElementById("mostrarRegistro").addEventListener("click", () => mostrarFormulario("registro"));
  document.getElementById("mostrarAcceso").addEventListener("click", () => mostrarFormulario("acceso"));
  document.getElementById("mostrarRecuperar").addEventListener("click", () => {
    const correoEscrito = document.getElementById("correoAcceso").value.trim();
    mostrarFormulario("recuperar");
    if (correoEscrito) document.getElementById("correoRecuperar").value = correoEscrito;
  });
  document.getElementById("volverAcceso").addEventListener("click", () => mostrarFormulario("acceso"));

  /* Recuperar contraseña: se manda un enlace al correo (lo envía Supabase) */
  formularioRecuperar.addEventListener("submit", async event => {
    event.preventDefault();
    const sb = obtenerSupabase();
    if (!sb) {
      mostrarMensaje(MENSAJE_SIN_CONFIGURAR);
      return;
    }
    const boton = formularioRecuperar.querySelector("button[type='submit']");
    const correo = String(new FormData(formularioRecuperar).get("correo")).trim().toLowerCase();
    boton.disabled = true;
    const { error } = await sb.auth.resetPasswordForEmail(correo, {
      redirectTo: new URL("cuenta.html", window.location.href).href
    });
    boton.disabled = false;
    if (error) {
      mostrarMensaje(/rate|limit|seconds|too many/i.test(error.message)
        ? "Pediste demasiados enlaces seguidos. Espera unos minutos e inténtalo de nuevo."
        : "No pudimos enviar el correo. Inténtalo de nuevo en unos minutos.");
      return;
    }
    // Mismo mensaje exista o no la cuenta, para no revelar qué correos están registrados
    mostrarMensaje("Si ese correo tiene una cuenta, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.");
  });

  /* Contraseña nueva: se llega aquí desde el enlace del correo */
  formularioNuevaClave.addEventListener("submit", async event => {
    event.preventDefault();
    const sb = obtenerSupabase();
    if (!sb) {
      mostrarMensaje(MENSAJE_SIN_CONFIGURAR);
      return;
    }
    const datos = new FormData(formularioNuevaClave);
    const clave = String(datos.get("clave"));
    if (clave !== String(datos.get("repetir"))) {
      mostrarErrorValidacion(document.getElementById("repetirClave"), "Las contraseñas no coinciden.");
      mostrarMensaje("Las contraseñas no coinciden.");
      return;
    }
    const boton = formularioNuevaClave.querySelector("button[type='submit']");
    boton.disabled = true;
    const { error } = await sb.auth.updateUser({ password: clave });
    boton.disabled = false;
    if (error) {
      if (/same|different|igual/i.test(error.message)) {
        mostrarMensaje("Elige una contraseña distinta a la anterior.");
      } else if (/session|jwt|expired|missing/i.test(error.message)) {
        mostrarFormulario("recuperar");
        mostrarMensaje("El enlace venció. Escribe tu correo para recibir uno nuevo.");
      } else {
        mostrarMensaje(`No pudimos guardar la contraseña: ${error.message}`);
      }
      return;
    }
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    formularioNuevaClave.reset();
    const cuenta = await obtenerCuentaActiva();
    if (cuenta) await mostrarPanel(cuenta);
    mostrarMensaje("Contraseña actualizada. Ya puedes usarla para iniciar sesión.");
  });
  document.getElementById("cerrarSesion").addEventListener("click", async () => {
    const sb = obtenerSupabase();
    if (sb) await sb.auth.signOut();
    const enlaceAdmin = document.getElementById("enlaceAdmin");
    if (enlaceAdmin) enlaceAdmin.hidden = true;
    mostrarFormulario("acceso");
    mostrarMensaje("Cerraste sesión.");
  });

  formularioRegistro.addEventListener("submit", async event => {
    event.preventDefault();
    const sb = obtenerSupabase();
    if (!sb) {
      mostrarMensaje(MENSAJE_SIN_CONFIGURAR);
      return;
    }

    const datos = new FormData(formularioRegistro);
    const correo = String(datos.get("correo")).trim().toLowerCase();
    const contrasena = String(datos.get("contrasena"));
    const cuentaYaExiste = () => {
      mostrarErrorValidacion(document.getElementById("correoRegistro"), "Ya existe una cuenta con ese correo. Inicia sesión.");
      mostrarMensaje("Ya existe una cuenta con ese correo. Inicia sesión.");
    };

    const { data, error } = await sb.auth.signUp({
      email: correo,
      password: contrasena,
      options: {
        emailRedirectTo: new URL("cuenta.html", window.location.href).href,
        data: {
          nombre: String(datos.get("nombre")).trim(),
          telefono: String(datos.get("telefono")).trim(),
          direccion: String(datos.get("direccion")).trim(),
          ciudad: String(datos.get("ciudad")).trim(),
          estado: String(datos.get("estado")).trim(),
          pais: String(datos.get("pais")).trim(),
          codigo_postal: String(datos.get("codigoPostal")).trim()
        }
      }
    });

    if (error) {
      if (/already|registered/i.test(error.message)) {
        cuentaYaExiste();
      } else {
        mostrarMensaje(`No pudimos crear tu cuenta: ${error.message}`);
      }
      return;
    }

    // Con la confirmación por correo activada, un correo repetido no da error: llega sin identidades
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      cuentaYaExiste();
      return;
    }

    formularioRegistro.reset();
    if (data.session) {
      const cuenta = await obtenerCuentaActiva();
      mostrarMensaje("Cuenta creada. Tus datos de envío quedaron guardados.");
      if (cuenta) await mostrarPanel(cuenta);
    } else {
      mostrarFormulario("acceso");
      mostrarMensaje("Cuenta creada. Revisa tu correo y confirma tu cuenta para poder iniciar sesión.");
    }
  });

  formularioAcceso.addEventListener("submit", async event => {
    event.preventDefault();
    const sb = obtenerSupabase();
    if (!sb) {
      mostrarMensaje(MENSAJE_SIN_CONFIGURAR);
      return;
    }

    const datos = new FormData(formularioAcceso);
    const correo = String(datos.get("correo")).trim().toLowerCase();
    const { error } = await sb.auth.signInWithPassword({
      email: correo,
      password: String(datos.get("contrasena"))
    });

    if (error) {
      if (/confirm/i.test(error.message)) {
        mostrarMensaje("Confirma tu correo: te enviamos un enlace para activar tu cuenta.");
      } else {
        const texto = "El correo o la contraseña no son correctos. Inténtalo de nuevo.";
        mostrarErrorValidacion(document.getElementById("contrasenaAcceso"), texto);
        mostrarMensaje(texto);
      }
      return;
    }

    const cuenta = await obtenerCuentaActiva();
    formularioAcceso.reset();
    mostrarMensaje("Sesión iniciada.");
    if (cuenta) await mostrarPanel(cuenta);
  });

  (async () => {
    const sbInicio = obtenerSupabase();
    if (!sbInicio) {
      mostrarFormulario("acceso");
      mostrarMensaje(MENSAJE_SIN_CONFIGURAR);
      return;
    }

    // Llegada desde el enlace de recuperación del correo
    if (typeof sbInicio.auth.onAuthStateChange === "function") {
      sbInicio.auth.onAuthStateChange(evento => {
        if (evento === "PASSWORD_RECOVERY") mostrarFormulario("nuevaClave");
      });
    }
    const hash = window.location.hash || "";
    if (/(^#|&)error(_code)?=/.test(hash)) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      mostrarFormulario("recuperar");
      mostrarMensaje("El enlace venció o ya se usó. Escribe tu correo para recibir uno nuevo.");
      return;
    }
    if (/(^#|&)type=recovery/.test(hash)) {
      const { data: sesionRecuperacion } = await sbInicio.auth.getSession();
      if (sesionRecuperacion?.session) {
        mostrarFormulario("nuevaClave");
      } else {
        mostrarFormulario("recuperar");
        mostrarMensaje("No pudimos validar el enlace. Escribe tu correo para recibir uno nuevo.");
      }
      return;
    }

    const cuentaActiva = await obtenerCuentaActiva();
    if (cuentaActiva) {
      await mostrarPanel(cuentaActiva);
    } else {
      mostrarFormulario("acceso");
    }
  })();
}

async function precargarDatosEnvio() {
  const mensajeCompra = document.getElementById("mensajeCompra");
  if (!document.getElementById("formCompra") || !mensajeCompra) return;

  if (!obtenerSupabase()) {
    mensajeCompra.classList.add("error-compra");
    mensajeCompra.textContent = MENSAJE_SIN_CONFIGURAR;
    return;
  }

  const cuenta = await obtenerCuentaActiva();
  if (!cuenta) {
    mostrarAvisoInicioSesion(mensajeCompra);
    return;
  }

  const valores = {
    nombreCompleto: cuenta.nombre,
    correo: cuenta.correo,
    telefono: cuenta.telefono,
    direccion: cuenta.direccion,
    ciudad: cuenta.ciudad,
    estado: cuenta.estado,
    pais: cuenta.pais || "México",
    codigoPostal: cuenta.codigoPostal
  };
  Object.entries(valores).forEach(([id, valor]) => {
    const campo = document.getElementById(id);
    if (campo && !campo.value) campo.value = valor;
  });
}

/* FILTRO COMBINADO (TEXTO + PAÍS) */
function filtrarTodo() {
  const campoBusqueda = document.getElementById("busqueda");
  const filtroPais = document.getElementById("filtroPais");
  const galeria = document.getElementById("contenedorGaleria");
  if (!campoBusqueda || !filtroPais || !galeria) return;

  const normalizar = texto => texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
  const texto = normalizar(campoBusqueda.value.trim());
  const pais = filtroPais.value;
  const cards = Array.from(galeria.querySelectorAll(".producto-card"));
  let productosVisibles = 0;

  cards.forEach(card => {
    const contenido = normalizar(card.textContent);
    const coincideTexto = contenido.includes(texto);
    const coincidePais = pais === "todos" || card.dataset.pais === pais;
    const visible = coincideTexto && coincidePais;
    card.hidden = !visible;
    if (visible) productosVisibles += 1;
  });

  const sinResultados = document.getElementById("sinResultados");
  if (sinResultados) {
    sinResultados.hidden = productosVisibles > 0;
  }
}

/* SEGUIMIENTO DE PEDIDO (pedido.html) */
function inicializarSeguimientoPedido() {
  const panelPedido = document.getElementById("panelPedido");
  if (!panelPedido) return;

  const mensajeBusqueda = document.getElementById("mensajeBusqueda");
  const numeroPedidoTitulo = document.getElementById("numeroPedidoTitulo");
  const fechaPedido = document.getElementById("fechaPedido");
  const trackerPedido = document.getElementById("trackerPedido");
  const pasosPedido = Array.from(trackerPedido.querySelectorAll(".tracker-paso"));
  const historialPedido = document.getElementById("historialPedido");
  const productosPedido = document.getElementById("productosPedido");
  let pedidoActual = null;
  let etapaSeleccionada = 0;

  const mostrarMensajeBusqueda = (texto, esError = false, enlace = null) => {
    mensajeBusqueda.replaceChildren(document.createTextNode(texto));
    if (enlace) {
      const vinculo = document.createElement("a");
      vinculo.href = enlace.href;
      vinculo.textContent = enlace.texto;
      mensajeBusqueda.append(" ", vinculo);
    }
    mensajeBusqueda.classList.toggle("mensaje-busqueda-error", esError);
  };

  const mostrarPedido = () => {
    const estadoActual = pedidoActual.estadoActual;
    const pasoSeleccionado = pasosPedido[etapaSeleccionada];
    const tituloSeleccionado = pasoSeleccionado.querySelector("strong").textContent;
    const historial = Array.isArray(pedidoActual.historial) ? pedidoActual.historial : [];
    const progreso = pasosPedido.length > 1
      ? Math.round((estadoActual / (pasosPedido.length - 1)) * 80)
      : 0;

    panelPedido.hidden = false;
    numeroPedidoTitulo.textContent = pedidoActual.numero;
    fechaPedido.textContent = formatearFecha(pedidoActual.fecha);
    trackerPedido.style.setProperty("--tracker-progress", `${progreso}%`);

    pasosPedido.forEach((paso, index) => {
      paso.classList.toggle("paso-completado", index < estadoActual);
      paso.classList.toggle("paso-actual", index === estadoActual);
      paso.classList.toggle("paso-pendiente", index > estadoActual);
      paso.classList.toggle("paso-seleccionado", index === etapaSeleccionada);
      paso.setAttribute("aria-pressed", index === etapaSeleccionada ? "true" : "false");

      if (index === estadoActual) {
        paso.setAttribute("aria-current", "step");
      } else {
        paso.removeAttribute("aria-current");
      }

      const ultimoEvento = historial.slice().reverse().find(evento => evento.estado === index);
      paso.querySelector("small").textContent = ultimoEvento
        ? formatearFecha(ultimoEvento.fecha)
        : "Pendiente";
    });

    const tituloActual = pasosPedido[estadoActual].querySelector("strong").textContent;
    document.getElementById("estadoPedido").textContent = estadoActual === pasosPedido.length - 1
      ? "¡Pedido entregado!"
      : `Estado actual: ${tituloActual}`;
    document.getElementById("etapaConsultada").textContent = `Etapa seleccionada: ${tituloSeleccionado}`;
    document.getElementById("descripcionPedido").textContent = pasoSeleccionado.dataset.detalle;
    document.getElementById("ubicacionPedido").textContent = pasoSeleccionado.dataset.ubicacion;

    historialPedido.replaceChildren();
    historial.slice().reverse().forEach(evento => {
      const paso = pasosPedido[evento.estado];
      if (!paso) return;

      const elemento = document.createElement("div");
      const titulo = document.createElement("strong");
      const fecha = document.createElement("small");
      elemento.className = "timeline-item";
      titulo.textContent = paso.querySelector("strong").textContent;
      fecha.textContent = formatearFecha(evento.fecha);
      elemento.append(titulo, fecha);
      historialPedido.append(elemento);
    });

    productosPedido.replaceChildren();
    pedidoActual.items.forEach(item => {
      const fila = document.createElement("div");
      const detalle = document.createElement("div");
      const nombre = document.createElement("strong");
      const clave = document.createElement("small");
      const precio = document.createElement("span");

      fila.className = "pedido-producto";
      detalle.className = "pedido-producto-detalle";
      nombre.textContent = item.nombre;
      clave.textContent = `Clave: ${item.clave || "sin asignar"}`
        + (item.cantidad > 1 ? ` · Cantidad: ${item.cantidad}` : "");
      precio.textContent = `$${item.precio * item.cantidad}`;
      detalle.append(nombre, clave);
      fila.append(crearImagenProducto(item, "pedido-producto-foto"), detalle, precio);
      productosPedido.append(fila);
    });
    document.getElementById("totalPedido").textContent = `Total: $${pedidoActual.total}`;
  };

  const cargarPedido = async numero => {
    panelPedido.hidden = true;
    const sb = obtenerSupabase();
    if (!sb) {
      mostrarMensajeBusqueda(MENSAJE_SIN_CONFIGURAR, true);
      return;
    }

    mostrarMensajeBusqueda("Consultando tu pedido…");
    const cuenta = await obtenerCuentaActiva();
    if (!cuenta) {
      mostrarMensajeBusqueda("Inicia sesión para ver el seguimiento de tus pedidos.", false, {
        href: "cuenta.html",
        texto: "Ir a mi cuenta"
      });
      return;
    }

    let consulta = sb
      .from("pedidos")
      .select("numero, creado_en, total, estado_actual, historial, detalle_pedido(producto_clave, cantidad, precio_unitario, productos(nombre))")
      .eq("usuario_id", cuenta.id)
      .order("creado_en", { ascending: false })
      .limit(1);
    if (numero) consulta = consulta.eq("numero", numero.trim().toUpperCase());

    const { data, error } = await consulta;
    if (error) {
      mostrarMensajeBusqueda("No pudimos cargar tu pedido. Inténtalo de nuevo más tarde.", true);
      return;
    }

    const fila = data && data[0];
    if (!fila) {
      mostrarMensajeBusqueda(numero
        ? "No encontramos ese pedido en tu cuenta."
        : "Todavía no tienes pedidos. Cuando confirmes una compra, su seguimiento aparecerá aquí.", Boolean(numero));
      return;
    }

    const ultimoEstado = pasosPedido.length - 1;
    pedidoActual = {
      numero: fila.numero,
      fecha: fila.creado_en,
      estadoActual: Math.min(Math.max(Number(fila.estado_actual) || 0, 0), ultimoEstado),
      historial: Array.isArray(fila.historial) ? fila.historial : [],
      total: Number(fila.total),
      items: (fila.detalle_pedido || []).map(detalle => {
        const catalogo = productosCatalogo.find(producto => producto.clave === detalle.producto_clave) || {};
        return {
          clave: detalle.producto_clave,
          nombre: detalle.productos?.nombre || catalogo.nombre || `Producto ${detalle.producto_clave}`,
          imagen: catalogo.imagen,
          alt: catalogo.alt,
          precio: Number(detalle.precio_unitario),
          cantidad: detalle.cantidad
        };
      })
    };
    etapaSeleccionada = pedidoActual.estadoActual;
    mostrarMensajeBusqueda(numero ? "Pedido encontrado." : "Mostrando tu compra más reciente.");
    mostrarPedido();
  };

  pasosPedido.forEach((paso, index) => {
    paso.addEventListener("click", () => {
      if (!pedidoActual) return;
      etapaSeleccionada = index;
      mostrarPedido();
    });
  });

  cargarPedido(new URLSearchParams(window.location.search).get("numero"));
}

/* FINALIZAR COMPRA (compra.html) */
function inicializarFormularioCompra() {
  const metodoPago = document.getElementById("metodoPago");
  if (metodoPago) {
    const seccionesPago = {
      tarjeta: document.getElementById("detalleTarjeta"),
      oxxo: document.getElementById("detalleOxxo"),
      transferencia: document.getElementById("detalleTransferencia")
    };

    metodoPago.addEventListener("change", () => {
      Object.keys(seccionesPago).forEach(metodo => {
        const seccion = seccionesPago[metodo];
        const activo = metodoPago.value === metodo;
        seccion.hidden = !activo;
        seccion.querySelectorAll("input").forEach(input => {
          input.disabled = !activo;
        });
      });
    });
    metodoPago.dispatchEvent(new Event("change"));
  }

  const formulario = document.getElementById("formCompra");
  if (!formulario) return;

  formulario.addEventListener("submit", async event => {
    event.preventDefault();
    const mensajeCompra = document.getElementById("mensajeCompra");
    const botonConfirmar = formulario.querySelector("button[type='submit']");
    const mostrarErrorCompra = texto => {
      mensajeCompra.classList.add("error-compra");
      mensajeCompra.textContent = texto;
      botonConfirmar.disabled = false;
    };

    if (carrito.length === 0) {
      mostrarErrorCompra("Agrega al menos un producto antes de confirmar el pedido.");
      return;
    }

    const sb = obtenerSupabase();
    if (!sb) {
      mostrarErrorCompra(MENSAJE_SIN_CONFIGURAR);
      return;
    }

    botonConfirmar.disabled = true;
    const cuenta = await obtenerCuentaActiva();
    if (!cuenta) {
      mostrarAvisoInicioSesion(mensajeCompra);
      botonConfirmar.disabled = false;
      return;
    }

    // Se agrupan las piezas repetidas: [{ clave: "001", cantidad: 2 }, ...]
    const cantidades = new Map();
    for (const item of carrito) {
      if (!item.clave) {
        mostrarErrorCompra(`"${item.nombre}" no tiene clave de producto. Quítalo del carrito y vuelve a agregarlo desde el catálogo.`);
        return;
      }
      cantidades.set(item.clave, (cantidades.get(item.clave) || 0) + 1);
    }
    const items = Array.from(cantidades, ([clave, cantidad]) => ({ clave, cantidad }));

    const cliente = {
      nombre: document.getElementById("nombreCompleto").value.trim(),
      telefono: document.getElementById("telefono").value.trim(),
      direccion: document.getElementById("direccion").value.trim(),
      ciudad: document.getElementById("ciudad").value.trim(),
      estado: document.getElementById("estado").value.trim(),
      pais: document.getElementById("pais").value.trim(),
      codigoPostal: document.getElementById("codigoPostal").value.trim()
    };
    const direccionEnvio = `${cliente.nombre}, ${cliente.direccion}, ${cliente.ciudad}, ${cliente.estado}, ${cliente.pais}, C.P. ${cliente.codigoPostal}, Tel. ${cliente.telefono}`;

    // El precio y el descuento los calcula la base de datos, no el navegador.
    // Los datos de tarjeta de esta demostración nunca se envían ni se guardan.
    const { data: numeroPedido, error } = await sb.rpc("crear_pedido", {
      p_items: items,
      p_direccion_envio: direccionEnvio,
      p_metodo_pago: metodoPago.value
    });
    if (error) {
      mostrarErrorCompra(`No pudimos registrar tu pedido: ${error.message}`);
      return;
    }

    // Se actualizan los datos de envío guardados en la cuenta (si falla, el pedido ya quedó registrado)
    await sb.from("usuarios").update({
      nombre: cliente.nombre,
      telefono: cliente.telefono,
      direccion: cliente.direccion,
      ciudad: cliente.ciudad,
      estado: cliente.estado,
      pais: cliente.pais,
      codigo_postal: cliente.codigoPostal
    }).eq("id", cuenta.id);

    const metodoSeleccionado = metodoPago.options[metodoPago.selectedIndex].text;
    mensajeCompra.classList.remove("error-compra");
    mensajeCompra.innerHTML = `
      <section class="confirmacion-compra">
        <span class="confirmacion-icono" aria-hidden="true">✓</span>
        <div>
          <h2>Pedido de demostración registrado</h2>
          <p>Método seleccionado: <strong>${metodoSeleccionado}</strong>. No se realizó ningún cobro.</p>
          <p>Tu número de pedido es: <strong>${numeroPedido}</strong></p>
          <a href="pedido.html?numero=${encodeURIComponent(numeroPedido)}" class="btn-primario">Ver seguimiento ahora</a>
          <a href="catalogo.html" class="btn-primario">Volver al catálogo</a>
        </div>
      </section>
    `;
    localStorage.removeItem("carrito");
    carrito = [];
    actualizarContador();
    formulario.reset();
    if (metodoPago) {
      metodoPago.dispatchEvent(new Event("change"));
    }
  });
}

/* CORREO DE LA TIENDA: cada mensaje de contacto también le llega aquí (servicio FormSubmit) */
const CORREO_TIENDA = "raices.artesanales08@gmail.com";

async function avisarPorCorreo(mensaje) {
  try {
    await fetch(`https://formsubmit.co/ajax/${CORREO_TIENDA}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        _subject: `Nuevo mensaje de contacto de ${mensaje.nombre}`,
        _template: "table",
        _captcha: "false",
        Nombre: mensaje.nombre,
        email: mensaje.correo,
        Mensaje: mensaje.mensaje
      })
    });
  } catch (error) {
    // Sin conexión o bloqueado: no se avisa al cliente, el mensaje ya está guardado
  }
}

/* FORMULARIO DE CONTACTO (contacto.html) */
function inicializarFormularioContacto() {
  const formulario = document.getElementById("formContacto");
  if (!formulario) return;

  formulario.addEventListener("submit", async event => {
    event.preventDefault();
    const sb = obtenerSupabase();
    if (!sb) {
      mostrarToast("⚠️ El formulario todavía no está conectado a la base de datos");
      return;
    }

    const boton = formulario.querySelector("button[type='submit']");
    const datos = new FormData(formulario);
    boton.disabled = true;
    const mensajeNuevo = {
      nombre: String(datos.get("nombre")).trim(),
      correo: String(datos.get("correo")).trim(),
      mensaje: String(datos.get("mensaje")).trim()
    };
    const { error } = await sb.from("mensajes_contacto").insert(mensajeNuevo);
    boton.disabled = false;

    if (error) {
      mostrarToast("❌ No pudimos enviar tu mensaje. Inténtalo de nuevo.");
      return;
    }
    // Copia por correo a la tienda. Si falla, el mensaje ya quedó guardado en la base de datos.
    avisarPorCorreo(mensajeNuevo);
    mostrarToast("✅ Mensaje enviado. Te responderemos pronto.");
    formulario.reset();
  });
}

/* Si el enlace del correo cae en otra página (por ejemplo, el inicio), se lleva a "Mi cuenta" */
if (/(^#|&)type=recovery/.test(window.location.hash) && !/cuenta\.html$/.test(window.location.pathname)) {
  window.location.replace(new URL("cuenta.html", window.location.href).href + window.location.hash);
}

/* INICIALIZACIÓN */
document.addEventListener("DOMContentLoaded", () => {
  actualizarContador();
  inicializarValidacionFormularios();
  inicializarCuenta();
  precargarDatosEnvio();
  inicializarSeguimientoPedido();
  inicializarFormularioCompra();
  inicializarFormularioContacto();
  cargarStockCatalogo();
});
