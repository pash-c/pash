const img = new Image();
img.crossOrigin = "anonymous";

const canvas = document.getElementById("vizzes");
const context = canvas.getContext("2d");
const cellSize = 5;

const paintings = [
    { file: "levitan_tranquility.jpg", artist: "Levitan", link: "https://en.wikipedia.org/wiki/Isaac_Levitan" },
    { file: "levitan_spring_in_italy.jpg", artist: "Levitan", link: "https://en.wikipedia.org/wiki/Isaac_Levitan" },
    { file: "levitan_a_quiet_monastery.jpg", artist: "Levitan", link: "https://en.wikipedia.org/wiki/Isaac_Levitan" },
    { file: "shishkin_rye.jpg", artist: "Shishkin", link: "https://en.wikipedia.org/wiki/Ivan_Shishkin" },
    { file: "vasilyev_wet_meadow.jpg", artist: "Vasilyev", link: "https://en.wikipedia.org/wiki/Fyodor_Vasilyev" },
    { file: "vasilyev_thaw.jpg", artist: "Vasilyev", link: "https://en.wikipedia.org/wiki/Fyodor_Vasilyev" },
    { file: "roerich_kiss_to_the_earth1.jpg", artist: "Roerich", link: "https://en.wikipedia.org/wiki/Nicholas_Roerich"},
    { file: "roerich_palace.jpg", artist: "Roerich", link: "https://en.wikipedia.org/wiki/Nicholas_Roerich"},
    { file: "roerich_star_of_hero.jpg", artist: "Roerich", link: "https://en.wikipedia.org/wiki/Nicholas_Roerich"},
    { file: "hopper_house_by_railroad.jpg", artist: "Hopper", link: "https://en.wikipedia.org/wiki/Edward_Hopper"},
    { file: "hopper_nighthawks.jpg", artist: "Hopper", link: "https://en.wikipedia.org/wiki/Edward_Hopper"},
    { file: "klimt_park.jpg", artist: "Klimt", link: "https://en.wikipedia.org/wiki/List_of_paintings_by_Gustav_Klimt"},
    { file: "balke_north_cape_by_moonlight.jpg", artist: "Balke", link: "https://en.wikipedia.org/wiki/Peder_Balke" },
    { file: "boudin_village_by_a_river.jpg", artist: "Boudin", link: "https://en.wikipedia.org/wiki/Eug%C3%A8ne_Boudin" },
    { file: "cezanne_pines_and_rocks.jpg", artist: "Cezanne", link: "https://en.wikipedia.org/wiki/Paul_C%C3%A9zanne" },
    { file: "matisse_piano_lesson.jpg", artist: "Matisse", link: "https://en.wikipedia.org/wiki/Henri_Matisse" },
    { file: "picabia_la_source.jpg", artist: "Picabia", link: "https://en.wikipedia.org/wiki/Francis_Picabia" },
    { file: "signac_notre_dame_de_la_garde.jpg", artist: "Signac", link: "https://en.wikipedia.org/wiki/Paul_Signac" },
    { file: "van_gogh_bouquet_of_flowers_in_a_vase.jpg", artist: "Van Gogh", link: "https://en.wikipedia.org/wiki/Vincent_van_Gogh" },
    { file: "van_gogh_olive_trees.jpg", artist: "Van Gogh", link: "https://en.wikipedia.org/wiki/Vincent_van_Gogh" },
    { file: "van_gogh_wheat_field_with_cypresses.jpg", artist: "Van Gogh", link: "https://en.wikipedia.org/wiki/Vincent_van_Gogh" },
  ];

const creditLink = document.querySelector(".image-credit");
let pick = null;
let queue = [];

function shuffle(list) {
    const shuffled = [...list];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// go through every painting once before repeating any
function showNextPainting() {
    if (queue.length === 0) {
        queue = shuffle(paintings);
        // don't show the same painting twice in a row after a reshuffle
        if (queue[queue.length - 1] === pick) queue.reverse();
    }
    pick = queue.pop();
    img.src = `images/downsampled/${pick.file}`;
}

document.querySelector(".next-image").addEventListener("click", showNextPainting);
showNextPainting();


let grid = []
let ogGrid = []
img.addEventListener("load", () => {
    resetAnimation();
    creditLink.href = pick.link;
    creditLink.textContent = pick.artist;

    //load image off screen
    let can = document.createElement('canvas');
    let ctx = can.getContext("2d");
    can.width = img.naturalWidth;
    can.height = img.naturalHeight;
    ctx.drawImage(img, 0, 0);
    img.style.display = "none";

    // get it's pixel data
    const imageData = ctx.getImageData(0,0,can.width,can.height);
    const pixelArray = imageData.data;

    //create the grid from pixel data
    grid = [];
    initializeImageGrid(grid, pixelArray, can.width, can.height);
    ogGrid = grid.map(row => row.map(cell => ({...cell})));

    canvas.width = can.width * cellSize;
    canvas.height = can.height * cellSize;
    drawGrid(grid)
});

let clickCount = 0;
let running = false;
let animationFrameId = null;

function resetAnimation() {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    running = false;
    clickCount = 0;
    rebuildProb = 0;
}

canvas.addEventListener(
    "click",
    () => {

    if (rebuildProb >= 1.0){
        resetAnimation();
        grid = ogGrid.map(row => row.map(cell => ({...cell})));
        drawGrid(grid);
    }
    clickCount++;

    if (clickCount == 1) {
        fadeImageEdges(grid, grid.length, grid[0].length);
        drawGrid(grid);
    } 
    if (clickCount == 2) {
        addRandomNoise(grid, .6);
        drawGrid(grid);
    }
    if (clickCount >= 3 && !running) {
        running = true;
        animationFrameId = requestAnimationFrame(tick);
    }
}
);

const updateInterval = 150;
let lastUpdate = 0;
let rebuildProb = 0;
function tick(time){
    if (!running) return;

    if (time - lastUpdate >= updateInterval){
        if(clickCount >= 4){
            rebuildProb= Math.min(rebuildProb+ .02, 1.0);
        }
        grid = conwayGame(grid, rebuildProb);
        lastUpdate = time;
        drawGrid(grid);

        // fully rebuilt, nothing left to animate
        if (rebuildProb >= 1.0) {
            running = false;
            animationFrameId = null;
            return;
        }
    }
    animationFrameId = requestAnimationFrame(tick);
}


// loop through the image, make a 2D array of objects {r:, g:, b:, a:}

function initializeImageGrid(grid, pixels, width, height) {
    for (let x=0; x< width; x++){
        grid[x] = []
        for (let y=0; y<height; y++){
            
            let red_idx = (y * width + x) * 4
            let red = pixels[red_idx]
            let green = pixels[red_idx + 1]
            let blue = pixels[red_idx + 2]
            let alpha = pixels[red_idx + 3]

            grid[x][y] = {'r': red, 'g': green, 'b': blue, 'alpha': alpha/255}
        }
    }
}

function drawGrid(grid) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (let x = 0; x < grid.length; x++) {
        for (let y = 0; y < grid[0].length; y++) {
            
            let c = grid[x][y]
            // change the fill style to the right one??
            context.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${c.alpha})`
            context.fillRect(
                x * cellSize,
                y * cellSize,
                cellSize-1,
                cellSize-1
            );
        }
    }
}


// gpt generated function for fading the edges of the images
function fadeImageEdges(grid){
    const width = grid.length
    const height = grid[0].length
    const fadeX = width * 0.07;
    const fadeY = height * 0.07;
    const maxProbability = 0.85;

    for (let x = 0; x < width; x++) {
        for (let y = 0; y < height; y++) {
            const distanceX = Math.min(x, width - 1 - x);
            const distanceY = Math.min(y, height - 1 - y);

            const normalizedDistance = Math.min(
                distanceX / fadeX,
                distanceY / fadeY
            );

            if (normalizedDistance < 1) {

                const edgeStrength = 1 - normalizedDistance;

                const probability = maxProbability * edgeStrength ** 2;

                if (Math.random() < probability) {
                    grid[x][y].alpha = 0;
                }
            }
        }
    }
}

function addRandomNoise(grid, noiseProb){
    const width = grid.length
    const height = grid[0].length
    for (let x = 0; x < width; x++) {
        for (let y = 0; y < height; y++) {
            if (Math.random() < noiseProb) {
                grid[x][y].alpha = 0;
            }
        }
    }    
}


// CONWAY LOGIC
function conwayGame(grid, rebuildProb) {
    const width = grid.length
    const height = grid[0].length
    let next_grid = [];
    for (let x=0; x<width; x++){
        next_grid[x] = []
        for (let y=0; y<height; y++){
            let neigh = numLiveNeighbors(grid,x,y)
            let n = neigh[0]
            let avg_r = neigh[1]
            let avg_g = neigh[2]
            let avg_b = neigh[3]
            
            //slowly randomly rebuild the grid
            if (rebuildProb){
                if (Math.random() < rebuildProb){
                    next_grid[x][y] = {...ogGrid[x][y]};
                    continue;
                }
            }
            //this is averaged regular grid
            if (n === 3) {
                next_grid[x][y] = {'r': avg_r, 'g': avg_g, 'b': avg_b, 'alpha':1.0};
            }
            else if((grid[x][y].alpha != 0) && n === 2){
                next_grid[x][y] = {...grid[x][y]};
            }
            else{
                next_grid[x][y] = {...grid[x][y], alpha:0};
            }
        }
    }
    return next_grid
}
function numLiveNeighbors(grid, x, y) {
    const width = grid.length;
    const height = grid[0].length;
    let count=0;
    let red_total = 0;
    let blue_total = 0;
    let green_total = 0;
    for (let x1 = Math.max(x-1, 0); x1 <= Math.min(x+1, width-1); x1++ ){
        for (let y1 = Math.max(y-1, 0); y1 <= Math.min(y+1, height-1); y1++){

            if(x1===x && y1===y ){
                continue;
            }
            if(grid[x1][y1].alpha != 0){
                red_total += grid[x1][y1].r
                green_total += grid[x1][y1].g
                blue_total += grid[x1][y1].b
                count += 1
            }
        }
    }
    if (count == 0 ) return [0,0,0,0]
    return [count, red_total/count, green_total/count, blue_total/count];
}


