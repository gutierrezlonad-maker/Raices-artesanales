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
  toast.classList.add("mostrar");
  setTimeout(() => {
    toast.classList.remove("mostrar");
  }, 2800);
}

/* AGREGAR AL CARRITO */
function agregarCarrito(nombre, precio, clave) {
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
      totalElemento.innerHTML = `Subtotal: $${total} — <span style="color:var(--secundario)">Descuento 10% (-$${descuento})</span><br>Total Final: $${total - descuento}`;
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

/* FILTRO COMBINADO (TEXTO + PAÍS) */
function filtrarTodo() {
  const texto = document.getElementById("busqueda").value.toLowerCase();
  const pais = document.getElementById("filtroPais").value;
  const cards = document.querySelectorAll(".galeria .card");

  cards.forEach(card => {
    const nombre = card.querySelector("h3").textContent.toLowerCase();
    const coincideTexto = nombre.includes(texto);
    const coincidePais = pais === "todos" || card.dataset.pais === pais;

    card.style.display = (coincideTexto && coincidePais) ? "flex" : "none";
  });
}

/* INICIALIZACIÓN */
document.addEventListener("DOMContentLoaded", () => {
  actualizarContador();

  const panelPedido = document.getElementById("panelPedido");
  if (panelPedido) {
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
      const pedido = {
        numero: numeroPedido,
        fecha: fechaPedido,
        estadoActual: 0,
        historial: [{ estado: 0, fecha: fechaPedido }],
        items: carrito.map(item => ({ ...item })),
        total: totalFinal
      };

      pedidos.push(pedido);
      localStorage.setItem("pedidosRaices", JSON.stringify(pedidos));
      localStorage.setItem("ultimoPedido", numeroPedido);

      const metodoSeleccionado = metodoPago.options[metodoPago.selectedIndex].text;
      mensajeCompra.classList.remove("error-compra");
      mensajeCompra.innerHTML = `
        <section class="confirmacion-compra">
          <span class="confirmacion-icono" aria-hidden="true">✓</span>
          <div>
            <h2>✅ Pedido de demostración registrado</h2>
            <p>Método seleccionado: <strong>${metodoSeleccionado}</strong>. No se realizó ningún cobro.</p>
            <p>Tu número de pedido es: <strong>${numeroPedido}</strong></p>
            <a href="pedido.html?numero=${encodeURIComponent(numeroPedido)}" class="btn-primario">Ver seguimiento ahora</a>
            <p>Te llevaremos al seguimiento en unos segundos.</p>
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

      window.setTimeout(() => {
        window.location.assign(`pedido.html?numero=${encodeURIComponent(numeroPedido)}`);
      }, 3000);
    });
  }
});