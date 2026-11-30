/* FUNCIONES COMPARTIDAS PARA EL CATALOGO, EL CARRITO, LAS CUENTAS Y LOS PEDIDOS */
import supabase from './supabase.js';

/* DATOS DE PRODUCTOS USADOS PARA COMPLETAR LA INFORMACION DEL CARRITO */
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

/* RECUPERA EL CARRITO DEL NAVEGADOR Y COMPLETA LOS DATOS DE CADA PRODUCTO */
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

/* MUESTRA UN AVISO TEMPORAL EN LAS PAGINAS QUE TIENEN UN CONTENEDOR TOAST */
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

/* AGREGA UN PRODUCTO, GUARDA EL CARRITO Y ACTUALIZA SU CONTADOR */
function agregarCarrito(nombre, precio, clave) {
  const producto = productosCatalogo.find(item => item.clave === clave);
  carrito.push(producto ? { ...producto, nombre, precio } : { nombre, precio, clave });
  localStorage.setItem("carrito", JSON.stringify(carrito));
  actualizarContador();
  mostrarToast(`✅ "${nombre}" agregado al carrito`);
}

/* ACTUALIZA EL NUMERO DE PRODUCTOS MOSTRADO EN EL MENU */
function actualizarContador() {
  const contador = document.getElementById("contador");
  if (contador) {
    contador.textContent = carrito.length;
  }
}

/* DIBUJA LOS PRODUCTOS, EL TOTAL Y EL DESCUENTO DEL CARRITO */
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
      totalElemento.innerHTML = `Subtotal: $${total} — <span style="color:var(--secundario)">Descuento 10% (-$${descuento})</span><br>Total Final: $${total - descuento}`;
    } else {
      totalElemento.innerHTML = `Total a pagar: $${total}`;
    }
  }
}

/* ELIMINA UN PRODUCTO O VACIA POR COMPLETO EL CARRITO GUARDADO */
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

/* DIBUJA EL RESUMEN DE LA COMPRA ANTES DE CONFIRMAR EL PEDIDO */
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

/* CREA LA IMAGEN DEL PRODUCTO O UN MARCADOR SI NO ESTA DISPONIBLE */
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

/* LEE LOS PEDIDOS GUARDADOS Y GENERA DATOS PARA MOSTRARLOS */
function cargarPedidos() {
  return JSON.parse(localStorage.getItem("pedidosRaices")) || [];
}

function generarNumeroPedido(pedidos) {
  let numero;
  const anio = new Date().getFullYear();

  do {
    numero = `RA-${anio}-${Math.floor(100000 + Math.random() * 900000)}`;
  } while (pedidos.some(pedido => pedido.numero === numero));

  return numero;
}

function formatearFecha(fecha) {
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "Fecha no disponible";

  return valor.toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

/* CONSTRUYE MENSAJES CLAROS PARA LOS ERRORES DE LOS CAMPOS */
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

/* CLAVES PARA GUARDAR CUENTAS DE DEMOSTRACION Y SU SESION EN EL NAVEGADOR */
const CLAVE_CUENTAS = "cuentasRaices";
const CLAVE_SESION = "sesionRaices";

function cargarCuentas() {
  return JSON.parse(localStorage.getItem(CLAVE_CUENTAS) || "[]");
}

function obtenerCuentaActiva() {
  const correo = localStorage.getItem(CLAVE_SESION);
  if (!correo) return null;
  return cargarCuentas().find(cuenta => cuenta.correo === correo) || null;
}

async function calcularHashContrasena(contrasena, sal) {
  const clave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(contrasena),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const resultado = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: sal,
    iterations: 150000,
    hash: "SHA-256"
  }, clave, 256);

  return Array.from(new Uint8Array(resultado), byte => byte.toString(16).padStart(2, "0")).join("");
}

function obtenerSalHexadecimal(sal) {
  return Uint8Array.from(sal.match(/.{2}/g) || [], byte => parseInt(byte, 16));
}

function guardarCuentas(cuentas) {
  localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(cuentas));
}

/* CONTROLA EL REGISTRO, EL ACCESO, LA RECUPERACION Y EL PANEL DE CUENTA */
function inicializarCuenta() {
  const formularioRegistro = document.getElementById("formRegistro");
  const formularioAcceso = document.getElementById("formAcceso");
  const panelCuenta = document.getElementById("panelCuenta");
  if (!formularioRegistro || !formularioAcceso || !panelCuenta) return;

  const mensaje = document.getElementById("mensajeCuenta");
  const mostrarMensaje = texto => {
    mensaje.textContent = texto;
  };
  const mostrarPanel = cuenta => {
    formularioAcceso.hidden = true;
    formularioRegistro.hidden = true;
    panelCuenta.hidden = false;
    document.getElementById("cuentaNombre").textContent = cuenta.nombre;
    document.getElementById("cuentaCorreo").textContent = cuenta.correo;
    document.getElementById("cuentaDireccion").textContent =
      `${cuenta.direccion}, ${cuenta.ciudad}, C.P. ${cuenta.codigoPostal}`;

    const pedidosCuenta = cargarPedidos()
      .filter(pedido => pedido.cuentaEmail === cuenta.correo
        || pedido.cliente?.correo?.trim().toLowerCase() === cuenta.correo)
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    const listaPedidos = document.getElementById("pedidosCuenta");
    listaPedidos.replaceChildren();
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
      detalle.textContent = `${formatearFecha(pedido.fecha)} · Total: $${Number(pedido.total).toLocaleString("es-MX")}`;
      const indiceEstado = Number.isInteger(pedido.estadoActual) ? pedido.estadoActual : 0;
      estado.className = "pedido-cuenta-estado";
      estado.textContent = `Estado: ${estadosPedido[indiceEstado] || "Pedido registrado"}`;
      productos.className = "pedido-cuenta-productos";
      (Array.isArray(pedido.items) ? pedido.items : []).forEach(item => {
        const producto = document.createElement("li");
        producto.textContent = item.nombre;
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
    const registroActivo = tipo === "registro";
    formularioAcceso.hidden = registroActivo;
    formularioRegistro.hidden = !registroActivo;
    panelCuenta.hidden = true;
    mostrarMensaje("");
  };

  document.getElementById("mostrarRegistro").addEventListener("click", () => mostrarFormulario("registro"));
  document.getElementById("mostrarAcceso").addEventListener("click", () => mostrarFormulario("acceso"));
  document.getElementById("cerrarSesion").addEventListener("click", () => {
    localStorage.removeItem(CLAVE_SESION);
    mostrarFormulario("acceso");
    mostrarMensaje("Cerraste sesión en este navegador.");
  });

  formularioRegistro.addEventListener("submit", async event => {
    event.preventDefault();
    if (!crypto.subtle || !crypto.getRandomValues) {
      mostrarMensaje("Para crear una cuenta de demostración, abre el sitio desde localhost o una conexión segura (HTTPS).");
      return;
    }

    const datos = new FormData(formularioRegistro);
    const correo = String(datos.get("correo")).trim().toLowerCase();
    const contrasena = String(datos.get("contrasena"));
    if (cargarCuentas().some(cuenta => cuenta.correo === correo)) {
      mostrarErrorValidacion(document.getElementById("correoRegistro"), "Ya existe una cuenta con ese correo. Inicia sesión.");
      mostrarMensaje("Ya existe una cuenta con ese correo. Inicia sesión.");
      return;
    }

    const sal = crypto.getRandomValues(new Uint8Array(16));
    const salHex = Array.from(sal, byte => byte.toString(16).padStart(2, "0")).join("");
    const cuenta = {
      nombre: String(datos.get("nombre")).trim(),
      correo,
      telefono: String(datos.get("telefono")).trim(),
      direccion: String(datos.get("direccion")).trim(),
      ciudad: String(datos.get("ciudad")).trim(),
      codigoPostal: String(datos.get("codigoPostal")).trim(),
      sal: salHex,
      hashContrasena: await calcularHashContrasena(contrasena, sal)
    };
    const cuentas = cargarCuentas();
    cuentas.push(cuenta);
    guardarCuentas(cuentas);
    localStorage.setItem(CLAVE_SESION, correo);
    formularioRegistro.reset();
    mostrarMensaje("Cuenta de demostración creada. Tus datos de envío quedaron guardados en este navegador.");
    mostrarPanel(cuenta);
  });

  formularioAcceso.addEventListener("submit", async event => {
    event.preventDefault();
    if (!crypto.subtle) {
      mostrarMensaje("Para iniciar sesión, abre el sitio desde localhost o una conexión segura (HTTPS).");
      return;
    }

    const datos = new FormData(formularioAcceso);
    const correo = String(datos.get("correo")).trim().toLowerCase();
    const cuenta = cargarCuentas().find(item => item.correo === correo);
    if (!cuenta) {
      mostrarErrorValidacion(document.getElementById("correoAcceso"), "No encontramos una cuenta con ese correo. Regístrate para continuar.");
      mostrarMensaje("No encontramos una cuenta con ese correo. Regístrate para continuar.");
      return;
    }

    const hash = await calcularHashContrasena(String(datos.get("contrasena")), obtenerSalHexadecimal(cuenta.sal));
    if (hash !== cuenta.hashContrasena) {
      mostrarErrorValidacion(document.getElementById("contrasenaAcceso"), "La contraseña no es correcta. Inténtalo de nuevo.");
      mostrarMensaje("La contraseña no es correcta. Inténtalo de nuevo.");
      return;
    }

    localStorage.setItem(CLAVE_SESION, cuenta.correo);
    formularioAcceso.reset();
    mostrarMensaje("Sesión iniciada.");
    mostrarPanel(cuenta);
  });

  const cuentaActiva = obtenerCuentaActiva();
  if (cuentaActiva) {
    mostrarPanel(cuentaActiva);
  } else {
    mostrarFormulario("acceso");
  }
}

function precargarDatosEnvio() {
  const cuenta = obtenerCuentaActiva();
  if (!cuenta) return;

  const valores = {
    nombreCompleto: cuenta.nombre,
    correo: cuenta.correo,
    telefono: cuenta.telefono,
    direccion: cuenta.direccion,
    ciudad: cuenta.ciudad,
    codigoPostal: cuenta.codigoPostal
  };
  Object.entries(valores).forEach(([id, valor]) => {
    const campo = document.getElementById(id);
    if (campo && !campo.value) campo.value = valor;
  });
}

/* FILTRA EL CATALOGO POR TEXTO Y PAIS, INCLUSO SI LA BUSQUEDA TIENE ACENTOS */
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

/* INICIA LAS FUNCIONES QUE DEPENDEN DE QUE EL DOCUMENTO YA ESTE CARGADO */
document.addEventListener("DOMContentLoaded", () => {
  actualizarContador();
  inicializarValidacionFormularios();
  inicializarCuenta();
  precargarDatosEnvio();

  const panelPedido = document.getElementById("panelPedido");
  if (panelPedido) {
    /* BUSCA Y DIBUJA EL SEGUIMIENTO DEL PEDIDO SELECCIONADO */
    const mensajeBusqueda = document.getElementById("mensajeBusqueda");
    const numeroPedidoTitulo = document.getElementById("numeroPedidoTitulo");
    const fechaPedido = document.getElementById("fechaPedido");
    const trackerPedido = document.getElementById("trackerPedido");
    const pasosPedido = Array.from(trackerPedido.querySelectorAll(".tracker-paso"));
    const avancePedido = document.getElementById("avanzarEstado");
    const historialPedido = document.getElementById("historialPedido");
    const productosPedido = document.getElementById("productosPedido");
    let pedidosGuardados = [];
    let pedidoActual = null;
    let etapaSeleccionada = 0;

    const guardarPedidoActual = () => {
      localStorage.setItem("pedidosRaices", JSON.stringify(pedidosGuardados));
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
        clave.textContent = `Clave: ${item.clave || "sin asignar"}`;
        precio.textContent = `$${item.precio}`;
        detalle.append(nombre, clave);
        fila.append(crearImagenProducto(item, "pedido-producto-foto"), detalle, precio);
        productosPedido.append(fila);
      });
      document.getElementById("totalPedido").textContent = `Total: $${pedidoActual.total}`;

      const siguientePaso = pasosPedido[estadoActual + 1];
      avancePedido.disabled = !siguientePaso;
      avancePedido.innerHTML = siguientePaso
        ? `Avanzar a ${siguientePaso.querySelector("strong").textContent} <span aria-hidden="true">→</span>`
        : "Pedido entregado ✓";
    };

    const buscarPedido = numero => {
      const numeroBuscado = numero.trim().toLocaleUpperCase();
      pedidosGuardados = cargarPedidos();
      pedidoActual = pedidosGuardados.find(pedido =>
        pedido.numero.toLocaleUpperCase() === numeroBuscado
      );

      if (!pedidoActual) {
        panelPedido.hidden = true;
        mensajeBusqueda.textContent = "No pudimos cargar ese pedido. Finaliza una compra para ver su seguimiento aquí.";
        mensajeBusqueda.classList.add("mensaje-busqueda-error");
        return;
      }

      localStorage.setItem("ultimoPedido", pedidoActual.numero);
      const ultimoEstado = pasosPedido.length - 1;
      const estadoGuardado = Number.isInteger(pedidoActual.estadoActual)
        ? Math.min(Math.max(pedidoActual.estadoActual, 0), ultimoEstado)
        : 0;
      pedidoActual.estadoActual = estadoGuardado;
      pedidoActual.historial = Array.isArray(pedidoActual.historial) ? pedidoActual.historial : [];
      const avanzoEstado = pedidoActual.estadoActual < ultimoEstado;

      if (avanzoEstado) {
        pedidoActual.estadoActual += 1;
        pedidoActual.historial.push({
          estado: pedidoActual.estadoActual,
          fecha: new Date().toISOString()
        });
      }

      etapaSeleccionada = pedidoActual.estadoActual;
      guardarPedidoActual();
      mensajeBusqueda.textContent = avanzoEstado
        ? "Pedido encontrado. El seguimiento avanzó una etapa."
        : "Pedido encontrado. El pedido ya está entregado.";
      mensajeBusqueda.classList.remove("mensaje-busqueda-error");
      mostrarPedido();
    };

    pasosPedido.forEach((paso, index) => {
      paso.addEventListener("click", () => {
        if (!pedidoActual) return;
        etapaSeleccionada = index;
        mostrarPedido();
      });
    });

    avancePedido.addEventListener("click", () => {
      if (!pedidoActual || pedidoActual.estadoActual >= pasosPedido.length - 1) return;
      pedidoActual.estadoActual += 1;
      pedidoActual.historial.push({
        estado: pedidoActual.estadoActual,
        fecha: new Date().toISOString()
      });
      etapaSeleccionada = pedidoActual.estadoActual;
      guardarPedidoActual();
      mostrarPedido();
    });

    const numeroInicial = new URLSearchParams(window.location.search).get("numero")
      || localStorage.getItem("ultimoPedido");
    if (numeroInicial) {
      buscarPedido(numeroInicial);
    } else {
      mensajeBusqueda.textContent = "Cuando confirmes una compra, su número y seguimiento aparecerán aquí.";
    }
  }

  const metodoPago = document.getElementById("metodoPago");
  if (metodoPago) {
    /* MUESTRA SOLO LOS CAMPOS DEL METODO DE PAGO ELEGIDO */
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
  if (formulario) {
    /* VALIDA EL CARRITO, GUARDA EL PEDIDO Y MUESTRA SU CONFIRMACION */
    formulario.addEventListener("submit", event => {
      event.preventDefault();
      const mensajeCompra = document.getElementById("mensajeCompra");
      if (carrito.length === 0) {
        mensajeCompra.textContent = "Agrega al menos un producto antes de confirmar el pedido.";
        mensajeCompra.classList.add("error-compra");
        return;
      }

      const pedidos = cargarPedidos();
      const numeroPedido = generarNumeroPedido(pedidos);
      const fechaPedido = new Date().toISOString();
      const total = carrito.reduce((suma, item) => suma + item.precio, 0);
      const totalFinal = carrito.length >= 3 ? Math.round(total * 0.9) : total;
      const cuentaActiva = obtenerCuentaActiva();
      const cliente = {
        nombre: document.getElementById("nombreCompleto").value.trim(),
        correo: document.getElementById("correo").value.trim(),
        telefono: document.getElementById("telefono").value.trim(),
        direccion: document.getElementById("direccion").value.trim(),
        ciudad: document.getElementById("ciudad").value.trim(),
        codigoPostal: document.getElementById("codigoPostal").value.trim()
      };
      const pedido = {
        numero: numeroPedido,
        fecha: fechaPedido,
        estadoActual: 0,
        historial: [{ estado: 0, fecha: fechaPedido }],
        items: carrito.map(item => ({ ...item })),
        total: totalFinal,
        cliente,
        cuentaEmail: cuentaActiva?.correo || null
      };

      if (cuentaActiva) {
        cuentaActiva.nombre = cliente.nombre;
        cuentaActiva.telefono = cliente.telefono;
        cuentaActiva.direccion = cliente.direccion;
        cuentaActiva.ciudad = cliente.ciudad;
        cuentaActiva.codigoPostal = cliente.codigoPostal;
        guardarCuentas(cargarCuentas().map(cuenta =>
          cuenta.correo === cuentaActiva.correo ? cuentaActiva : cuenta
        ));
      }

      pedidos.push(pedido);
      localStorage.setItem("pedidosRaices", JSON.stringify(pedidos));
      localStorage.setItem("ultimoPedido", numeroPedido);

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
      formulario.querySelector("button[type='submit']").disabled = true;
      localStorage.removeItem("carrito");
      carrito = [];
      actualizarContador();
      formulario.reset();
      if (metodoPago) {
        metodoPago.dispatchEvent(new Event("change"));
      }
    });
  }
});