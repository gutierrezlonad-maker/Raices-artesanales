// Actualizaciones del script principal para persistir pedidos en Supabase.
// Se guarda en un archivo separado y se carga después de script.js.

(async () => {
  if (!window.supabase || !supabaseRaices) return;

  async function obtenerSesion() {
    const { data, error } = await supabaseRaices.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  async function guardarPedidoEnSupabase(pedido, items, metodoPago) {
    const sesion = await obtenerSesion();
    if (!sesion?.user) throw new Error("Debes iniciar sesión para confirmar un pedido.");

    const { data: orden, error } = await supabaseRaices
      .from("orders")
      .insert({
        user_id: sesion.user.id,
        order_number: pedido.numero,
        status: 0,
        total: pedido.total,
        payment_method: metodoPago,
        customer_name: pedido.cliente.nombre,
        customer_email: pedido.cliente.correo,
        customer_phone: pedido.cliente.telefono,
        shipping_address: pedido.cliente.direccion,
        shipping_city: pedido.cliente.ciudad,
        postal_code: pedido.cliente.codigoPostal
      })
      .select("id")
      .single();
    if (error) throw error;

    const filas = items.map(item => ({
      order_id: orden.id,
      product_key: item.clave || "",
      product_name: item.nombre,
      product_image: item.imagen || null,
      product_alt: item.alt || null,
      unit_price: item.precio,
      quantity: 1
    }));

    const { error: errorItems } = await supabaseRaices.from("order_items").insert(filas);
    if (errorItems) throw errorItems;

    const { error: errorHistorial } = await supabaseRaices
      .from("order_history")
      .insert({ order_id: orden.id, status: 0, location: "Tienda artesanal" });
    if (errorHistorial) throw errorHistorial;

    return orden.id;
  }

  async function cargarPedidosSupabase() {
    const sesion = await obtenerSesion();
    if (!sesion?.user) return [];

    const { data: ordenes, error } = await supabaseRaices
      .from("orders")
      .select("*, order_items(*), order_history(*)")
      .eq("user_id", sesion.user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;

    return (ordenes || []).map(orden => {
      const historial = (orden.order_history || [])
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        .map(evento => ({ estado: evento.status, fecha: evento.created_at }));
      return {
        numero: orden.order_number,
        fecha: orden.created_at,
        estadoActual: orden.status,
        historial,
        items: (orden.order_items || []).map(item => ({
          clave: item.product_key,
          nombre: item.product_name,
          imagen: item.product_image,
          alt: item.product_alt,
          precio: Number(item.unit_price)
        })),
        total: Number(orden.total),
        cliente: {
          nombre: orden.customer_name,
          correo: orden.customer_email,
          telefono: orden.customer_phone,
          direccion: orden.shipping_address,
          ciudad: orden.shipping_city,
          codigoPostal: orden.postal_code
        },
        cuentaEmail: sesion.user.email,
        supabaseId: orden.id
      };
    });
  }

  window.guardarPedidoSupabase = guardarPedidoEnSupabase;
  window.cargarPedidosSupabase = cargarPedidosSupabase;

  const formulario = document.getElementById("formCompra");
  if (!formulario) return;

  formulario.addEventListener("submit", async event => {
    event.preventDefault();
    event.stopImmediatePropagation();

    const mensaje = document.getElementById("mensajeCompra");
    if (!Array.isArray(window.carrito) || window.carrito.length === 0) {
      mensaje.textContent = "Agrega al menos un producto antes de confirmar el pedido.";
      mensaje.classList.add("error-compra");
      return;
    }

    try {
      const sesion = await obtenerSesion();
      if (!sesion?.user) {
        mensaje.textContent = "Debes iniciar sesión o crear una cuenta antes de confirmar el pedido.";
        mensaje.classList.add("error-compra");
        window.location.href = "cuenta.html";
        return;
      }

      const items = window.carrito.map(item => ({ ...item }));
      const total = items.reduce((suma, item) => suma + Number(item.precio), 0);
      const totalFinal = items.length >= 3 ? Math.round(total * 0.9) : total;
      const cliente = {
        nombre: document.getElementById("nombreCompleto").value.trim(),
        correo: document.getElementById("correo").value.trim(),
        telefono: document.getElementById("telefono").value.trim(),
        direccion: document.getElementById("direccion").value.trim(),
        ciudad: document.getElementById("ciudad").value.trim(),
        codigoPostal: document.getElementById("codigoPostal").value.trim()
      };
      const pedidos = await cargarPedidosSupabase();
      let numero;
      do {
        numero = `RA-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      } while (pedidos.some(pedido => pedido.numero === numero));

      const fecha = new Date().toISOString();
      const pedido = {
        numero,
        fecha,
        estadoActual: 0,
        historial: [{ estado: 0, fecha }],
        items,
        total: totalFinal,
        cliente,
        cuentaEmail: sesion.user.email
      };
      const metodo = document.getElementById("metodoPago").options[document.getElementById("metodoPago").selectedIndex].text;
      await guardarPedidoEnSupabase(pedido, items, metodo);

      localStorage.setItem("pedidosRaices", JSON.stringify([pedido, ...JSON.parse(localStorage.getItem("pedidosRaices") || "[]")].slice(0, 50)));
      localStorage.setItem("ultimoPedido", numero);
      localStorage.removeItem("carrito");
      window.carrito = [];

      mensaje.classList.remove("error-compra");
      mensaje.innerHTML = `
        <section class="confirmacion-compra">
          <span class="confirmacion-icono" aria-hidden="true">✓</span>
          <div>
            <h2>Pedido guardado en la base de datos</h2>
            <p>Método seleccionado: <strong>${metodo}</strong>. No se realizó ningún cobro.</p>
            <p>Tu número de pedido es: <strong>${numero}</strong></p>
            <a href="pedido.html?numero=${encodeURIComponent(numero)}" class="btn-primario">Ver seguimiento</a>
          </div>
        </section>`;
      formulario.querySelector("button[type='submit']").disabled = true;
      formulario.reset();
    } catch (error) {
      console.error("Error guardando pedido:", error);
      mensaje.textContent = "No se pudo guardar el pedido en Supabase. Ejecuta supabase-orders.sql y vuelve a intentarlo.";
      mensaje.classList.add("error-compra");
    }
  }, true);
})();
