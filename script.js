// Arreglo de nodos y matriz de adyacencia.
const nodos = ["A", "B", "C", "D", "E", "F"];
// Disposición inicial del mapa; todos los nodos se pueden mover.
const posicionesIniciales = [[30, 90], [105, 25], [105, 155], [230, 155], [230, 25], [310, 90]];
const posiciones = posicionesIniciales.map(punto => punto.slice());
let caminoActual = [];
let nodoMovido = -1;
let puntero = null;
let desfaseX = 0;
let desfaseY = 0;
const I = Infinity;
const matriz = [
  [0, 10, 20, I, I, I],
  [10, 0, 5, I, 15, I],
  [20, 5, 0, 17, 10, I],
  [I, I, 17, 0, 10, 5],
  [I, 15, 10, 10, 0, 5],
  [I, I, I, 5, 5, 0]
];

function $(id) {
  return document.getElementById(id);
}

// Actualiza los cuatro selectores cuando se agrega un nodo.
function actualizarSelects() {
  const ids = ["origen-conexion", "destino-conexion", "origen-ruta", "destino-ruta"];

  for (const id of ids) {
    const select = $(id);
    const anterior = select.value;
    select.replaceChildren();

    for (let i = 0; i < nodos.length; i++) {
      select.add(new Option(nodos[i], i));
    }

    if (anterior !== "") select.value = anterior;
  }
}

$("form-nodo").onsubmit = function (e) {
  e.preventDefault();
  const nombre = $("nombre").value.trim().toUpperCase();

  if (!nombre || nodos.includes(nombre)) {
    $("mensaje-nodo").textContent = "Ingrese un nombre nuevo y válido.";
    return;
  }

  const nuevo = nodos.length - 6;
  nodos.push(nombre);
  posiciones.push([45 + (nuevo % 4) * 80, 215 + Math.floor(nuevo / 4) * 65]);
  for (const fila of matriz) fila.push(I);
  matriz.push(Array(nodos.length).fill(I));
  matriz[nodos.length - 1][nodos.length - 1] = 0;

  $("nombre").value = "";
  $("mensaje-nodo").textContent = "Nodo registrado. Arrástrelo para moverlo.";
  actualizarSelects();
  calcularRuta();
};

$("form-conexion").onsubmit = function (e) {
  e.preventDefault();
  const a = Number($("origen-conexion").value);
  const b = Number($("destino-conexion").value);

  if (a === b) {
    $("mensaje-conexion").textContent = "Seleccione nodos diferentes.";
    return;
  }

  const entrada = prompt("Distancia entre " + nodos[a] + " y " + nodos[b] + " (km):");
  if (entrada === null) return;

  const distancia = Number(entrada.trim().replace(",", "."));
  if (!Number.isFinite(distancia) || distancia <= 0) {
    $("mensaje-conexion").textContent = "Ingrese una distancia positiva.";
    return;
  }

  matriz[a][b] = distancia;
  matriz[b][a] = distancia;
  $("mensaje-conexion").textContent = "Conexión registrada.";
  calcularRuta();
};

// Algoritmo de Dijkstra.
function dijkstra(origen, destino, sinDirecta = false) {
  const n = nodos.length;
  const distancias = Array(n).fill(I);
  const visitados = Array(n).fill(false);
  const anteriores = Array(n).fill(-1);
  distancias[origen] = 0;

  for (let paso = 0; paso < n; paso++) {
    let u = -1;

    // Busca el nodo no visitado con menor distancia.
    for (let i = 0; i < n; i++) {
      if (!visitados[i] && (u === -1 || distancias[i] < distancias[u])) u = i;
    }

    if (u === -1 || distancias[u] === I || u === destino) break;
    visitados[u] = true;

    for (let v = 0; v < n; v++) {
      if (sinDirecta && u === origen && v === destino) continue;
      const nueva = distancias[u] + matriz[u][v];

      if (!visitados[v] && nueva < distancias[v]) {
        distancias[v] = nueva;
        anteriores[v] = u;
      }
    }
  }

  if (distancias[destino] === I) return null;

  const camino = [];
  for (let i = destino; i !== -1; i = anteriores[i]) camino.unshift(i);

  return { camino: camino, distancia: distancias[destino] };
}

function nombresRuta(ruta) {
  return ruta.camino.map(i => nodos[i]).join(" → ");
}

function km(distancia) {
  return Number(distancia.toFixed(6)) + " km";
}

function calcularRuta() {
  const a = Number($("origen-ruta").value);
  const b = Number($("destino-ruta").value);
  $("ruta-intermedia").hidden = true;
  $("ruta-optima").textContent = "";
  $("total").textContent = "";

  if (a === b) {
    $("ruta-directa").textContent = "Seleccione nodos diferentes.";
    dibujar([]);
    return;
  }

  if (matriz[a][b] === I) {
    $("ruta-directa").textContent = "Ruta directa: No existe.";
  } else {
    $("ruta-directa").textContent = "Ruta directa: " + nodos[a] + " → " + nodos[b] + " (" + km(matriz[a][b]) + ")";
    const intermedia = dijkstra(a, b, true);
    $("ruta-intermedia").hidden = false;
    $("ruta-intermedia").textContent = intermedia
      ? "Ruta con nodos intermedios: " + nombresRuta(intermedia) + " (" + km(intermedia.distancia) + ")"
      : "Ruta con nodos intermedios: No existe.";
  }

  const ruta = dijkstra(a, b);

  if (!ruta) {
    $("ruta-optima").textContent = "Ruta óptima: No existe.";
    dibujar([]);
    return;
  }

  $("ruta-optima").textContent = "Ruta óptima: " + nombresRuta(ruta);
  $("total").textContent = "Distancia: " + km(ruta.distancia);
  dibujar(ruta.camino);
}

$("form-ruta").onsubmit = function (e) {
  e.preventDefault();
  calcularRuta();
};

// Crea una figura SVG.
function figura(tipo, atributos, texto = "") {
  const elemento = document.createElementNS("http://www.w3.org/2000/svg", tipo);
  for (const nombre in atributos) {
    elemento.setAttribute(nombre, atributos[nombre]);
  }
  elemento.textContent = texto;
  $("grafo").appendChild(elemento);
}

// Dibuja el mapa sin cambiar las posiciones que ya existen.
function dibujar(camino) {
  caminoActual = camino;
  const svg = $("grafo");
  svg.replaceChildren();

  const filasNuevas = Math.ceil((nodos.length - 6) / 4);
  const ancho = 340 + (filasNuevas > 0 ? 80 * filasNuevas : 0);
  const alto = 180 + filasNuevas * 65;
  svg.setAttribute("viewBox", "0 0 " + ancho + " " + alto);
  // El diagrama original mantiene su escala incluso cuando el mapa crece.
  svg.style.width = (ancho / 340 * 100) + "%";

  const pesosIniciales = {
    "0-1": [59, 46], "0-2": [59, 134], "1-2": [92, 90],
    "1-4": [166, 16], "2-4": [158, 80], "2-3": [166, 146],
    "3-4": [243, 90], "4-5": [277, 45], "3-5": [277, 139]
  };

  // Primero las líneas, luego los pesos y los nodos.
  for (let i = 0; i < nodos.length; i++) {
    for (let j = i + 1; j < nodos.length; j++) {
      if (matriz[i][j] === I) continue;

      const [x1, y1] = posiciones[i];
      const [x2, y2] = posiciones[j];
      let activa = false;

      for (let k = 1; k < camino.length; k++) {
        if ((camino[k-1] === i && camino[k] === j) ||
            (camino[k-1] === j && camino[k] === i)) activa = true;
      }

      const conexion = i + "-" + j;
      // Zona transparente más ancha para seleccionar la línea con el dedo.
      figura("line", {x1, y1, x2, y2, class: "zona-conexion", "data-conexion": conexion});
      figura("line", {x1, y1, x2, y2, class: activa ? "arista activa" : "arista", "data-conexion": conexion});
    }
  }

  for (let i = 0; i < nodos.length; i++) {
    for (let j = i + 1; j < nodos.length; j++) {
      if (matriz[i][j] === I) continue;
      const [x1, y1] = posiciones[i];
      const [x2, y2] = posiciones[j];
      let x = (x1 + x2) / 2;
      let y = (y1 + y2) / 2 - 6;
      const pesoInicial = pesosIniciales[i + "-" + j];

      // Mantiene la etiqueta original y la desplaza junto con su conexión.
      if (pesoInicial) {
        x += pesoInicial[0] - (posicionesIniciales[i][0] + posicionesIniciales[j][0]) / 2;
        y += pesoInicial[1] - (posicionesIniciales[i][1] + posicionesIniciales[j][1]) / 2 + 6;
      }

      figura("text", {x, y, class: "peso", "data-conexion": i + "-" + j}, Number(matriz[i][j].toFixed(6)));
    }
  }

  for (let i = 0; i < nodos.length; i++) {
    const [x, y] = posiciones[i];
    const nombre = nodos[i].length > 4 ? nodos[i].slice(0, 3) + "…" : nodos[i];
    figura("circle", {cx: x, cy: y, r: 14, class: "nodo movible", "data-nodo": i});
    figura("text", {x, y, class: "nombre movible", "data-nodo": i}, nombre);
  }
}

// Arrastrar cualquier nodo con mouse o pantalla táctil.
const mapa = $("grafo");

// Un clic en la línea permite eliminar esa conexión.
mapa.addEventListener("click", function (e) {
  const conexion = e.target.getAttribute("data-conexion");
  if (conexion === null || puntero !== null) return;

  const [a, b] = conexion.split("-").map(Number);
  if (matriz[a][b] === I) return;
  if (!confirm("¿Eliminar la conexión entre " + nodos[a] + " y " + nodos[b] + "?")) return;

  matriz[a][b] = I;
  matriz[b][a] = I;
  $("mensaje-conexion").textContent = "Conexión eliminada.";
  calcularRuta();
});

function coordenadas(e) {
  const punto = mapa.createSVGPoint();
  punto.x = e.clientX;
  punto.y = e.clientY;
  return punto.matrixTransform(mapa.getScreenCTM().inverse());
}

mapa.addEventListener("pointerdown", function (e) {
  if (puntero !== null || (e.pointerType === "mouse" && e.button !== 0)) return;
  const dato = e.target.getAttribute("data-nodo");
  if (dato === null) return;

  nodoMovido = Number(dato);
  puntero = e.pointerId;
  const punto = coordenadas(e);
  desfaseX = posiciones[nodoMovido][0] - punto.x;
  desfaseY = posiciones[nodoMovido][1] - punto.y;
  e.preventDefault();
  mapa.setPointerCapture(puntero);
});

mapa.addEventListener("pointermove", function (e) {
  if (nodoMovido === -1 || e.pointerId !== puntero) return;
  e.preventDefault();

  // Permite desplazar el mapa horizontalmente al arrastrar cerca del borde.
  const contenedor = mapa.parentElement;
  const limites = contenedor.getBoundingClientRect();
  if (e.clientX > limites.right - 18) contenedor.scrollLeft += 12;
  if (e.clientX < limites.left + 18) contenedor.scrollLeft -= 12;

  const punto = coordenadas(e);
  const vista = mapa.viewBox.baseVal;
  const x = Math.max(15, Math.min(vista.width - 15, punto.x + desfaseX));
  const y = Math.max(15, Math.min(vista.height - 15, punto.y + desfaseY));
  posiciones[nodoMovido] = [x, y];
  dibujar(caminoActual);
});

function soltarNodo(e) {
  if (e.pointerId !== puntero) return;
  const id = puntero;
  nodoMovido = -1;
  puntero = null;
  if (mapa.hasPointerCapture(id)) mapa.releasePointerCapture(id);
}

mapa.addEventListener("pointerup", soltarNodo);
mapa.addEventListener("pointercancel", soltarNodo);
mapa.addEventListener("lostpointercapture", soltarNodo);

actualizarSelects();
$("destino-conexion").value = "1";
$("destino-ruta").value = "3";
calcularRuta();
