(() => {
    "use strict";

    const progressBar = document.getElementById("scroll-progress");
    const miniHeader = document.getElementById("mini-header");

    const updateScrollUi = () => {
        if (progressBar) {
            const scrollable = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
            progressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
        }
        if (miniHeader) {
            miniHeader.style.display = window.scrollY > 300 ? "block" : "none";
        }
    };

    window.addEventListener("scroll", updateScrollUi, { passive: true });
    updateScrollUi();

    const boxes = document.querySelectorAll(".box");
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                entry.target.classList.toggle("show", entry.isIntersecting);
            });
        }, { threshold: 0.08 });
        boxes.forEach((box) => observer.observe(box));
    } else {
        boxes.forEach((box) => box.classList.add("show"));
    }

    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".sub-nav .nav-item").forEach((link) => {
        if (link.getAttribute("href") === currentPage) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        }
    });

    let archiveDialog = document.getElementById("archive-dialog");
    let openArchiveButton = document.getElementById("open-archive");

    if (!archiveDialog) {
        openArchiveButton = document.createElement("button");
        openArchiveButton.type = "button";
        openArchiveButton.id = "open-archive";
        openArchiveButton.className = "archive-float-button";
        openArchiveButton.setAttribute("aria-haspopup", "dialog");
        openArchiveButton.innerHTML = '<span class="archive-float-status"></span>SERVER ĐÃ NGỪNG HOẠT ĐỘNG';
        document.body.appendChild(openArchiveButton);

        archiveDialog = document.createElement("dialog");
        archiveDialog.id = "archive-dialog";
        archiveDialog.className = "archive-dialog";
        archiveDialog.setAttribute("aria-labelledby", "archive-dialog-title");
        archiveDialog.innerHTML = `
            <button type="button" class="archive-dialog-close" id="close-archive" aria-label="Đóng thông báo">×</button>
            <span class="archive-status-badge">SERVER ĐÃ NGỪNG HOẠT ĐỘNG</span>
            <h2 id="archive-dialog-title">Kết thúc hành trình, không kết thúc kỷ niệm</h2>
            <p>Sullivan Servers hiện đã ngừng hoạt động. Các world lịch sử vẫn được lưu lại để mọi người tải về, lưu giữ làm kỷ niệm.</p>
            <div class="archive-dialog-actions">
                <a href="develop.html#server-archive" class="archive-dialog-primary">Xem lịch sử &amp; tải World</a>
            </div>
        `;
        document.body.appendChild(archiveDialog);
    }

    const closeArchiveButton = document.getElementById("close-archive");
    const archivePrimaryLink = archiveDialog?.querySelector(".archive-dialog-primary");

    openArchiveButton?.addEventListener("click", () => {
        if (typeof archiveDialog?.showModal === "function") {
            archiveDialog.showModal();
        } else {
            archiveDialog?.setAttribute("open", "");
        }
    });

    const closeArchive = () => {
        if (typeof archiveDialog?.close === "function") {
            archiveDialog.close();
        } else {
            archiveDialog?.removeAttribute("open");
        }
    };

    closeArchiveButton?.addEventListener("click", closeArchive);
    archivePrimaryLink?.addEventListener("click", (event) => {
        closeArchive();
        if (currentPage === "develop.html") {
            event.preventDefault();
            document.getElementById("server-archive")?.scrollIntoView({ behavior: "smooth", block: "start" });
            window.history.replaceState(null, "", "#server-archive");
        }
    });
    archiveDialog?.addEventListener("click", (event) => {
        if (event.target === archiveDialog) closeArchive();
    });

    const copyText = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        textarea.remove();
        if (!copied) throw new Error("Clipboard unavailable");
    };

    document.querySelectorAll("[data-server-ip]").forEach((button) => {
        button.addEventListener("click", async () => {
            const ip = button.dataset.serverIp;
            const label = button.querySelector(".ip-text");
            try {
                await copyText(ip);
                if (label) label.textContent = "Đã sao chép IP";
                button.setAttribute("aria-label", `${ip} đã được sao chép`);
                window.setTimeout(() => {
                    if (label) label.textContent = ip;
                    button.setAttribute("aria-label", `Sao chép địa chỉ máy chủ ${ip}`);
                }, 1800);
            } catch {
                if (label) label.textContent = ip;
                button.setAttribute("aria-label", `Không thể sao chép. Địa chỉ máy chủ là ${ip}`);
            }
        });
    });

    const playerText = document.getElementById("player-count-text");
    const indicator = document.getElementById("indicator-dot");
    const statusApiUrl = playerText?.dataset.statusApi;

    if (playerText && statusApiUrl) {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 7000);

        fetch(statusApiUrl, { signal: controller.signal })
            .then((response) => {
                if (!response.ok) throw new Error("Status request failed");
                return response.json();
            })
            .then((data) => {
                window.clearTimeout(timeout);
                if (data.error) throw new Error("Server unreachable");
                const online = Number(data.players?.online ?? 0);
                playerText.textContent = `Đang trực tuyến: ${online}`;
                playerText.className = "online-state";
                indicator?.classList.add("online-dot");
                indicator?.classList.remove("offline-dot");
            })
            .catch(() => {
                window.clearTimeout(timeout);
                playerText.textContent = "Không thể kiểm tra trạng thái";
                playerText.className = "offline-state";
                indicator?.classList.add("offline-dot");
                indicator?.classList.remove("online-dot");
            });
    }

    let currentSlideIndex = 0;
    const track = document.getElementById("sliderTrack");
    const slides = track ? [...track.querySelectorAll(".slide-item")] : [];

    const showSlide = (direction) => {
        if (!track || slides.length === 0) return;
        currentSlideIndex = (currentSlideIndex + direction + slides.length) % slides.length;
        track.style.transform = `translateX(${-currentSlideIndex * 100}%)`;
        track.setAttribute("aria-live", "polite");
    };

    window.changeSlide = showSlide;
    document.querySelectorAll(".nav-arrow").forEach((button) => {
        if (button.hasAttribute("onclick")) return;
        button.addEventListener("click", () => {
            showSlide(button.classList.contains("next-btn") ? 1 : -1);
        });
    });

    const modal = document.getElementById("lightboxModal");
    const modalImage = document.getElementById("lightboxImg");
    const modalCaption = document.getElementById("lightboxCaption");

    window.openLightbox = (slideNumber) => {
        const slide = slides[slideNumber - 1];
        if (!slide || !modal || !modalImage) return;
        const image = slide.querySelector("img");
        modalImage.src = image?.src || "";
        modalImage.alt = image?.alt || "Ảnh hướng dẫn";
        if (modalCaption) {
            modalCaption.textContent = slide.querySelector(".slide-caption")?.textContent || "";
        }
        modal.classList.add("open");
        modal.hidden = false;
        modal.setAttribute("aria-hidden", "false");
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
    };

    window.closeLightbox = (event) => {
        if (!modal) return;
        if (!event || event.target === modal || event.target.classList.contains("lightbox-close")) {
            modal.classList.remove("open");
            modal.hidden = true;
            modal.setAttribute("aria-hidden", "true");
        }
    };

    modal?.querySelector(".lightbox-close")?.addEventListener("click", () => window.closeLightbox());
    slides.forEach((slide) => {
        if (!slide.dataset.slide) return;
        const openSlide = () => window.openLightbox(Number(slide.dataset.slide));
        slide.addEventListener("click", openSlide);
        slide.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openSlide();
            }
        });
    });
    modal?.addEventListener("click", (event) => window.closeLightbox(event));
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") window.closeLightbox();
    });
})();
