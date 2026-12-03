const apiKey = "b000733577cbe9e78d6a4112a411960c";
const userId = "201112550@N08";
const apiEndpoint = "https://api.flickr.com/services/rest/";

const artistsContainer = document.getElementById("listeartistes");
const photosContainer = document.getElementById("photocontainer");
const status = document.getElementById("status");
const searchWrap = document.getElementById("search-wrap");
const searchInput = document.getElementById("search");
const visitButton = document.getElementById("button-visite");
const artistsButton = document.getElementById("button-artistes");
const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightbox-image");

let artists = [];
let photos = [];
let currentPhotoIndex = 0;
let visiblePhotoIndices = [];

async function loadArtists() {
    const response = await fetch("Artistes/ListeArtistes.json");
    if (!response.ok) throw new Error("Impossible de charger la liste des artistes.");
    artists = await response.json();
}

function setActiveView(view) {
    const isVisit = view === "visit";
    visitButton.classList.toggle("is-active", isVisit);
    artistsButton.classList.toggle("is-active", !isVisit);
    visitButton.setAttribute("aria-pressed", String(isVisit));
    artistsButton.setAttribute("aria-pressed", String(!isVisit));
    searchWrap.hidden = isVisit;
    searchInput.value = "";
    photosContainer.hidden = !isVisit;
    artistsContainer.hidden = isVisit;
    if (isVisit) artistsContainer.replaceChildren();
}

function renderArtists(filter = "") {
    photosContainer.hidden = true;
    const normalizedFilter = filter.trim().toLocaleLowerCase("fr");
    const filtered = artists.filter((artist) => {
        const name = `${artist.PrenomArtiste} ${artist.NomArtiste}`.toLocaleLowerCase("fr");
        return name.includes(normalizedFilter);
    });

    artistsContainer.replaceChildren();
    if (!filtered.length) {
        artistsContainer.innerHTML = '<p class="empty-state">Aucun artiste ne correspond à cette recherche.</p>';
        status.textContent = "0 artiste trouvé";
        return;
    }

    status.textContent = `${filtered.length} artiste${filtered.length > 1 ? "s" : ""}`;
    filtered.forEach((artist) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "artiste";
        const title = document.createElement("h2");
        title.textContent = `${artist.PrenomArtiste} ${artist.NomArtiste}`;
        card.appendChild(title);
        card.addEventListener("click", () => showArtist(artist));
        artistsContainer.appendChild(card);
    });
}

function showArtist(artist) {
    artistsContainer.replaceChildren();
    const back = document.createElement("button");
    back.type = "button";
    back.className = "view-switcher__button";
    back.textContent = "← Tous les artistes";
    back.addEventListener("click", () => renderArtists(searchInput.value));
    artistsContainer.appendChild(back);

    const profile = document.createElement("article");
    profile.className = "empty-state";
    const title = document.createElement("h2");
    title.textContent = `${artist.PrenomArtiste} ${artist.NomArtiste}`;
    profile.appendChild(title);

    if (artist.Description) {
        artist.Description.split(/\n{2,}/).forEach((paragraph) => {
            const text = document.createElement("p");
            text.textContent = paragraph.replace(/\n/g, " ");
            profile.appendChild(text);
        });
    } else {
        const text = document.createElement("p");
        text.textContent = "Présentation bientôt disponible.";
        profile.appendChild(text);
    }
    artistsContainer.appendChild(profile);

    const artistName = artist.NomCompletArtiste || `${artist.PrenomArtiste} ${artist.NomArtiste}`;
    const normalizedArtistName = artistName.trim().toLocaleLowerCase("fr");
    const artistPhotoIndices = photos
        .map((photo, index) => ({ photo, index }))
        .filter(({ photo }) => photo.nomcompletartiste.trim().toLocaleLowerCase("fr") === normalizedArtistName)
        .map(({ index }) => index);

    photosContainer.hidden = false;
    renderPhotos(artistPhotoIndices);
}

function parsePhotoTitle(title) {
    const parts = title.split("_");
    return {
        nomcompletartiste: parts[0]?.trim() || "",
        titre: parts[1]?.trim() || "Œuvre sans titre",
        technique: parts[2]?.trim() || "",
        taille: parts[3]?.trim() || "",
        prix: parts[4]?.trim() || ""
    };
}

async function fetchPhotos() {
    const params = new URLSearchParams({
        method: "flickr.people.getPublicPhotos",
        api_key: apiKey,
        user_id: userId,
        extras: "description,url_o,url_c,url_h",
        format: "json",
        nojsoncallback: "1",
        per_page: "250"
    });
    const response = await fetch(`${apiEndpoint}?${params}`);
    if (!response.ok) throw new Error("Impossible de charger les œuvres.");
    const data = await response.json();
    if (data.stat === "fail") throw new Error(data.message || "Impossible de charger les œuvres.");

    photos = data.photos.photo
        .map((photo) => {
            const parsedTitle = parsePhotoTitle(photo.title);
            const artistName = photo.description?._content?.trim();
            return {
                ...parsedTitle,
                nomcompletartiste: artistName || parsedTitle.nomcompletartiste,
                id: photo.id,
                url_c: photo.url_c,
                url_h: photo.url_h,
                url_o: photo.url_o
            };
        })
        .sort((a, b) => a.nomcompletartiste.localeCompare(b.nomcompletartiste, "fr") ||
            a.titre.localeCompare(b.titre, "fr"));
}

function renderPhotos(photoIndices = photos.map((_, index) => index)) {
    photosContainer.replaceChildren();
    visiblePhotoIndices = photoIndices;
    if (!photoIndices.length) {
        photosContainer.innerHTML = '<p class="empty-state">Aucune œuvre disponible pour le moment.</p>';
        status.textContent = "Aucune œuvre pour cet artiste";
        return;
    }

    status.textContent = `${photoIndices.length} œuvre${photoIndices.length > 1 ? "s" : ""}`;
    photoIndices.forEach((index) => {
        const photo = photos[index];
        const card = document.createElement("button");
        card.type = "button";
        card.className = "oeuvre";
        card.setAttribute("aria-label", `Afficher l’œuvre de ${photo.nomcompletartiste}`);

        const image = document.createElement("img");
        image.className = "mediaImg";
        image.src = photo.url_c || photo.url_h || photo.url_o;
        image.alt = photo.nomcompletartiste ? `Œuvre de ${photo.nomcompletartiste}` : "Œuvre exposée";
        image.loading = "lazy";

        const artist = document.createElement("p");
        artist.className = "oeuvre__artist";
        artist.textContent = photo.nomcompletartiste;

        const meta = document.createElement("p");
        meta.className = "oeuvre__meta";
        meta.textContent = [photo.technique, photo.taille, photo.prix].filter(Boolean).join(" · ");

        card.append(image, artist, meta);
        card.addEventListener("click", () => openLightbox(index));
        photosContainer.appendChild(card);
    });
}

function openLightbox(index) {
    currentPhotoIndex = (index + photos.length) % photos.length;
    const photo = photos[currentPhotoIndex];
    lightboxImage.src = photo.url_o || photo.url_h || photo.url_c;
    lightboxImage.alt = photo.nomcompletartiste ? `Œuvre de ${photo.nomcompletartiste}` : "Œuvre exposée";
    document.getElementById("lightbox-artist").textContent = photo.nomcompletartiste;
    document.getElementById("lightbox-technique").textContent = photo.technique;
    document.getElementById("lightbox-size").textContent = photo.taille;
    document.getElementById("lightbox-price").textContent = photo.prix;
    if (!lightbox.open) lightbox.showModal();
}

function moveLightbox(direction) {
    const currentVisibleIndex = visiblePhotoIndices.indexOf(currentPhotoIndex);
    const nextVisibleIndex = (currentVisibleIndex + direction + visiblePhotoIndices.length) % visiblePhotoIndices.length;
    openLightbox(visiblePhotoIndices[nextVisibleIndex]);
}

visitButton.addEventListener("click", () => {
    setActiveView("visit");
    renderPhotos();
});
artistsButton.addEventListener("click", () => {
    setActiveView("artists");
    renderArtists(searchInput.value);
});
searchInput.addEventListener("input", () => renderArtists(searchInput.value));
document.getElementById("lightbox-close").addEventListener("click", () => lightbox.close());
document.getElementById("lightbox-prev").addEventListener("click", () => moveLightbox(-1));
document.getElementById("lightbox-next").addEventListener("click", () => moveLightbox(1));
lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
});
document.addEventListener("keydown", (event) => {
    if (!lightbox.open) return;
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
});

async function initialize() {
    setActiveView("visit");
    status.textContent = "Chargement des œuvres…";
    try {
        await Promise.all([loadArtists(), fetchPhotos()]);
        renderPhotos();
    } catch (error) {
        console.error(error);
        status.textContent = "";
        photosContainer.innerHTML = '<p class="empty-state">Le contenu n’a pas pu être chargé. Vérifiez votre connexion puis rechargez la page.</p>';
    }
}

initialize();
