const canvas = document.getElementById("canvas");
const colorPicker = document.getElementById("color-picker");
const clearButton = document.getElementById("clear-button");
const eraseButton = document.getElementById("erase-button");
const modeLabel = document.getElementById("mode-label");
const importButton = document.getElementById("import-button");
const fileInput = document.getElementById("file-input");
const saveTileButton = document.getElementById("save-tile-button");
const clearLibraryButton = document.getElementById("clear-library-button");
const tileLibrary = document.getElementById("tiles");
const emptyColor = "#080d05";
let erasing = false;
let painting = false;

for (let i = 0; i < 256; i++) {
    const pixel = document.createElement("div");
    pixel.classList.add("pixel");

    pixel.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        painting = true;
        paintPixel(pixel, event.button === 2);
    });

    pixel.addEventListener("pointerenter", (event) => {
        if (painting) paintPixel(pixel, event.buttons === 2);
    });

    canvas.appendChild(pixel);
}

function paintPixel(pixel, forceErase = false) {
    pixel.style.backgroundColor = forceErase || erasing ? emptyColor : colorPicker.value;
}

window.addEventListener("pointerup", () => {
    painting = false;
});

canvas.addEventListener("contextmenu", (event) => event.preventDefault());

clearButton.addEventListener("click", () => {
    canvas.querySelectorAll(".pixel").forEach((pixel) => {
        pixel.style.backgroundColor = emptyColor;
    });
});

eraseButton.addEventListener("click", () => {
    erasing = !erasing;
    modeLabel.textContent = `Mode: ${erasing ? "Eraser" : "Paint"}`;
});

const palette = document.getElementById("palette");
["#b9fe0a", "#d5ff5b", "#ffffff", "#ff3030", "#ff8c00", "#ffe500", "#00aaff", "#2857ff", "#b34cff", emptyColor].forEach((color) => {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.setAttribute("aria-label", `Use color ${color}`);
    swatch.style.width = "18px";
    swatch.style.height = "18px";
    swatch.style.margin = "2px";
    swatch.style.padding = "0";
    swatch.style.background = color;
    swatch.addEventListener("click", () => {
        colorPicker.value = color;
        erasing = false;
        modeLabel.textContent = "Mode: Paint";
    });
    palette.appendChild(swatch);
});

importButton.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;

    const width = Number(document.getElementById("tile-w").value) || 16;
    const height = Number(document.getElementById("tile-h").value) || 16;
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
        const source = document.createElement("canvas");
        source.width = image.naturalWidth;
        source.height = image.naturalHeight;
        source.getContext("2d").drawImage(image, 0, 0);

        for (let y = 0; y + height <= source.height; y += height) {
            for (let x = 0; x + width <= source.width; x += width) {
                const tile = document.createElement("canvas");
                tile.width = width;
                tile.height = height;
                tile.getContext("2d").drawImage(source, x, y, width, height, 0, 0, width, height);
                addTileToLibrary(tile);
            }
        }

        URL.revokeObjectURL(url);
        fileInput.value = "";
    };

    image.onerror = () => URL.revokeObjectURL(url);
    image.src = url;
});

function addTileToLibrary(tile) {
    const preview = document.createElement("canvas");
    preview.width = 64;
    preview.height = 64;
    preview.style.width = "64px";
    preview.style.height = "64px";
    preview.style.cursor = "pointer";

    const context = preview.getContext("2d");
    context.imageSmoothingEnabled = false;
    context.drawImage(tile, 0, 0, 64, 64);
    preview.addEventListener("click", () => loadTile(tile));
    tileLibrary.appendChild(preview);
}

function loadTile(tile) {
    const data = tile.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, tile.width, tile.height);

    canvas.querySelectorAll(".pixel").forEach((pixel, index) => {
        const x = index % 16;
        const y = Math.floor(index / 16);
        const sourceX = Math.min(tile.width - 1, Math.floor(x * tile.width / 16));
        const sourceY = Math.min(tile.height - 1, Math.floor(y * tile.height / 16));
        const offset = (sourceY * tile.width + sourceX) * 4;

        pixel.style.backgroundColor = data.data[offset + 3] === 0
            ? emptyColor
            : `rgb(${data.data[offset]}, ${data.data[offset + 1]}, ${data.data[offset + 2]})`;
    });
}

saveTileButton.addEventListener("click", () => {
    const tile = document.createElement("canvas");
    tile.width = 16;
    tile.height = 16;
    const context = tile.getContext("2d");

    canvas.querySelectorAll(".pixel").forEach((pixel, index) => {
        context.fillStyle = pixel.style.backgroundColor || emptyColor;
        context.fillRect(index % 16, Math.floor(index / 16), 1, 1);
    });

    addTileToLibrary(tile);
});

clearLibraryButton.addEventListener("click", () => {
    tileLibrary.replaceChildren();
});
