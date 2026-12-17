// Arreglo de nodos y matriz de adyacencia.
const nodos = ["A", "B", "C", "D", "E", "F"];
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

  nodos.push(nombre);
  for (const fila of matriz) fila.push(I);
  matriz.push(Array(nodos.length).fill(I));
  matriz[nodos.length - 1][nodos.length - 1] = 0;

  $("nombre").value = "";
  $("mensaje-nodo").textContent = "Nodo registrado.";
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

// Dibuja las conexiones y los nodos. El mapa crece al agregar puntos.
function dibujar(camino) {
  const svg = $("grafo");
  svg.replaceChildren();

  let posiciones = [[30, 90], [105, 25], [105, 155], [230, 155], [230, 25], [310, 90]];
  svg.setAttribute("viewBox", "0 0 340 180");
  svg.style.minWidth = "";

  if (nodos.length > 6) {
    const radio = Math.max(110, nodos.length * 12);
    const lado = radio * 2 + 70;
    svg.setAttribute("viewBox", "0 0 " + lado + " " + lado);
    if (lado > 340) svg.style.minWidth = lado + "px";
    posiciones = [];
    for (let i = 0; i < nodos.length; i++) {
      const angulo = 2 * Math.PI * i / nodos.length;
      posiciones.push([lado / 2 + radio * Math.cos(angulo), lado / 2 + radio * Math.sin(angulo)]);
    }
  }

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

      figura("line", {x1, y1, x2, y2, class: activa ? "arista activa" : "arista"});
    }
  }

  for (let i = 0; i < nodos.length; i++) {
    for (let j = i + 1; j < nodos.length; j++) {
      if (matriz[i][j] === I) continue;
      const [x1, y1] = posiciones[i];
      const [x2, y2] = posiciones[j];
      const punto = (nodos.length === 6 && pesosIniciales[i + "-" + j]) ||
                    [(x1 + x2) / 2, (y1 + y2) / 2 - 6];
      figura("text", {x: punto[0], y: punto[1], class: "peso"}, Number(matriz[i][j].toFixed(6)));
    }
  }

  for (let i = 0; i < nodos.length; i++) {
    const [x, y] = posiciones[i];
    const nombre = nodos[i].length > 4 ? nodos[i].slice(0, 3) + "…" : nodos[i];
    figura("circle", {cx: x, cy: y, r: 14, class: "nodo"});
    figura("text", {x, y, class: "nombre"}, nombre);
  }
}

actualizarSelects();
$("destino-conexion").value = "1";
$("destino-ruta").value = "3";
calcularRuta();
