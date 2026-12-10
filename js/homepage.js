(function () {

    var editMode = false;
    var loaded = false;
    var fields = [];
    var records = {};

    var toggle = document.getElementById("homepage-edit-toggle");
    var save = document.getElementById("homepage-save");
    var status = document.getElementById("homepage-status");
    var toolbar = document.getElementById("homepage-toolbar");
    var slideshow = document.getElementById("slideshow1");
    var wrapper = slideshow.querySelector(".slides-wrapper");

    SWL_DB.showAdminControl(toggle);

    // Register editable content
    function addField(key, element, attribute) {
        if (!element) return;

        fields.push({
            key: key,
            element: element,
            attribute: attribute,
            input: null
        });
    }

    // Register director information
    addField("director_name",
        document.querySelector(".director-name"));

    addField("director_role",
        document.querySelector(".director-role"));

    addField("director_image",
        document.querySelector(".director img"), "src");

    // Register homepage paragraphs
    document.querySelectorAll(".text-blurb p")
        .forEach(function (element, i) {
            addField("paragraph_" + i, element);
        });

    // Register headings and list items
    document.querySelectorAll(
        ".text-blurb h2, .text-blurb h3, .text-blurb li"
    ).forEach(function (element, i) {
        addField("section_" + i, element);
    });

    // Register the four slideshow entries
    document.querySelectorAll(".slide")
        .forEach(function (slide, i) {
            addField("slide_" + i + "_text", slide.querySelector(".slide-text"));
            addField("slide_" + i + "_image", slide.querySelector(".slide-img"), "src");
            addField("slide_" + i + "_url", slide.querySelector(".slide-link"), "href");
            addField("slide_" + i + "_color", slide, "color");
        });

    function refreshSlideKeys() {
        fields = fields.filter(function (field) {
            return !/^slide_\d+_(text|image|url|color)$/.test(field.key);
        });

        var slides = wrapper.querySelectorAll(".slide");
        Array.prototype.forEach.call(slides, function (slide, i) {
            slide.setAttribute("aria-label", (i + 1) + " of " + slides.length);

            var link = slide.querySelector(".slide-link");
            if (!link) {
                link = document.createElement("a");
                link.className = "slide-link";
                slide.insertBefore(link, slide.firstChild);
            }

            var text = slide.querySelector(".slide-text");
            if (!text) {
                text = document.createElement("span");
                text.className = "slide-text";
                link.appendChild(text);
            }

            var image = slide.querySelector(".slide-img");
            if (!image) {
                image = document.createElement("img");
                image.className = "slide-img";
                image.alt = "";
                link.insertBefore(image, text);
            }

            addField("slide_" + i + "_text", text);
            addField("slide_" + i + "_image", image, "src");
            addField("slide_" + i + "_url", link, "href");
            addField("slide_" + i + "_color", slide, "color");
        });

        syncSlideLayout();
    }

    function syncSlideLayout() {
        var slides = wrapper.querySelectorAll(".slide");
        var count = slides.length;
        wrapper.style.width = count ? (count * 100) + "%" : "100%";
        Array.prototype.forEach.call(slides, function (slide) {
            slide.style.flex = "0 0 " + (count ? (100 / count) : 100) + "%";
        });
    }

    function addSlide() {
        var slide = document.createElement("div");
        slide.className = "slide";
        slide.innerHTML = '<div class="slide-body"><a class="slide-link"><img class="slide-img" alt=""><span class="slide-text"></span></a></div>';
        wrapper.appendChild(slide);
        refreshSlideKeys();
        renderEditMode();
    }

    var addButton = document.createElement("button");
    addButton.type = "button";
    addButton.id = "homepage-add-slide";
    addButton.className = "btn btn-light";
    addButton.textContent = "Add Slide";
    addButton.hidden = true;
    addButton.addEventListener("click", addSlide);

    var slideshowActions = document.createElement("div");
    slideshowActions.className = "slideshow-actions";
    slideshowActions.appendChild(addButton);
    slideshow.insertAdjacentElement("afterend", slideshowActions);

    // Read a field's current value
    function cssColorToHex(value) {
        if (!value) return "";
        if (/^#[0-9a-f]{6}$/i.test(value)) return value;
        if (/^#[0-9a-f]{3}$/i.test(value)) {
            return "#" + value[1] + value[1] + value[2] + value[2] + value[3] + value[3];
        }

        var canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        var context = canvas.getContext("2d");
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        var rgba = context.getImageData(0, 0, 1, 1).data;
        return "#" + [rgba[0], rgba[1], rgba[2]]
            .map(function (channel) { return channel.toString(16).padStart(2, "0"); })
            .join("");
    }

    function getValue(field) {
        if (field.attribute === "color") {
            return cssColorToHex(field.element.style.backgroundColor);
        }
        if (field.attribute) {
            return field.element.getAttribute(field.attribute) || "";
        }

        return field.element.textContent.trim();
    }

    // Allow only HTTP/HTTPS or relative URLs
    function validURL(value) {
        if (!value) return true;
        try {
            var url = new URL(value, document.baseURI);

            return url.protocol === "https:" ||
                   url.protocol === "http:";
        } catch (error) {
            return false;
        }
    }

    // Apply a saved value to the homepage
    function setValue(field, value) {
        value = value || "";
        if (field.attribute === "color") {
            if (value) field.element.style.backgroundColor = value;
            else field.element.style.removeProperty("background-color");
        } else if (field.attribute) {
            if (!value) {
                field.element.removeAttribute(field.attribute);
            } else if (validURL(value)) {
                field.element.setAttribute(field.attribute, value);
            }
        } else {
            if (getValue(field) !== value) {
                field.element.textContent = value;
            }
        }
    }

    // Load saved homepage content
    async function loadHomepage() {
        try {
            var rows = await SWL_DB.listHomepage();

            rows.forEach(function (row) {
                records[row.key] = row;
            });

            var savedCountRow = records.slide_count;
            var savedCount = savedCountRow ? parseInt(savedCountRow.value, 10) : NaN;
            if (savedCountRow && Number.isFinite(savedCount)) {
                var slides = Array.prototype.slice.call(wrapper.querySelectorAll(".slide"));
                while (slides.length > savedCount) slides.pop().remove();
                while (slides.length < savedCount) {
                    var slide = document.createElement("div");
                    slide.className = "slide";
                    slide.innerHTML = '<div class="slide-body"><a class="slide-link"><img class="slide-img" alt=""><span class="slide-text"></span></a></div>';
                    wrapper.appendChild(slide);
                    slides.push(slide);
                }
            }

            refreshSlideKeys();
            fields.forEach(function (field) {
                var row = records[field.key];
                if (row) setValue(field, row.value || "");
            });

            loaded = true;
            toggle.disabled = false;
            status.textContent = "";

        } catch (error) {
            console.error(error);
            status.textContent = "Could not load homepage content.";
        }
    }

    // Enable or disable editing
    function renderEditMode() {

        toggle.textContent = editMode
            ? "Edit Mode: ON"
            : "Edit Mode: OFF";

        toggle.style.backgroundColor =
            editMode ? "#ffc107" : "";

        toggle.style.color = editMode ? "#000" : "";

        save.hidden = !editMode;
        addButton.hidden = !editMode;

        if (!editMode) {
            fields.forEach(function (field) {
                if (field.input) {
                    field.input.remove();
                    field.input = null;
                }
                if (!field.attribute) {
                    field.element.contentEditable = "false";
                    field.element.style.outline = "";
                }
            });
            wrapper.querySelectorAll(".slide-edit-controls").forEach(function (panel) {
                panel.remove();
            });
        }

        if (editMode) {
            var slides = wrapper.querySelectorAll(".slide");
            Array.prototype.forEach.call(slides, function (slide, index) {
                var panel = slide.querySelector(".slide-edit-controls");
                if (!panel) {
                    panel = document.createElement("div");
                    panel.className = "slide-edit-controls";
                    slide.appendChild(panel);
                }

                panel.innerHTML = "";
                slide.classList.add("editing");

                var slideFields = fields.filter(function (field) {
                    var slideKeyPattern = new RegExp("^slide_" + index + "_(text|image|url|color)$");
                    return slideKeyPattern.test(field.key);
                });

                slideFields.forEach(function (field) {
                    var input = document.createElement("input");
                    input.type = "text";
                    input.value = getValue(field);
                    input.placeholder = field.key.endsWith("_text")
                        ? "Slide text (blank allowed)"
                        : field.key.endsWith("_image")
                            ? "Image URL (blank allowed)"
                            : field.key.endsWith("_url")
                                ? "Link URL (blank allowed)"
                                : "Slide color (name, hex, rgb)";
                    input.type = "text";
                    field.input = input;
                    panel.appendChild(input);
                });

                var deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "btn homepage-delete-slide";
                deleteButton.textContent = "Delete Slide";
                deleteButton.addEventListener("click", async function () {
                    deleteButton.disabled = true;
                    try {
                        var keys = [
                            "slide_" + index + "_text",
                            "slide_" + index + "_image",
                            "slide_" + index + "_url",
                            "slide_" + index + "_color"
                        ];
                        for (var key of keys) {
                            var record = records[key];
                            if (record) {
                                await SWL_DB.deleteHomepage(record.$id);
                                delete records[key];
                            }
                        }
                        slide.remove();
                        refreshSlideKeys();

                        var slideCount = wrapper.querySelectorAll(".slide").length;
                        records.slide_count = await SWL_DB.saveHomepage(
                            "slide_count",
                            String(slideCount),
                            records.slide_count ? records.slide_count.$id : null
                        );
                        renderEditMode();
                        status.textContent = "Slide deleted.";
                    } catch (error) {
                        console.error(error);
                        status.textContent = "Could not delete slide: " + error.message;
                    }
                });
                panel.appendChild(deleteButton);
            });
        } else {
            wrapper.querySelectorAll(".slide").forEach(function (slide) {
                slide.classList.remove("editing");
            });
        }

        syncSlideLayout();
    }

    // Prevent slideshow links opening during editing
    document.getElementById("slideshow1")
        .addEventListener("click", function (event) {
            if (editMode && event.target.closest(".slide-link")) {
                event.preventDefault();
            }
        });

    // Toggle Edit Mode
    toggle.addEventListener("click", function () {
        if (!loaded) return;

        editMode = !editMode;
        status.textContent = "";

        renderEditMode();
    });

    // Save homepage content
    save.addEventListener("click", async function () {

        save.disabled = true;
        toggle.disabled = true;
        status.textContent = "Saving...";

        try {

            for (var field of fields) {
                var value = field.input
                    ? field.input.value.trim()
                    : getValue(field);

                if (field.attribute && field.attribute !== "color" && !validURL(value)) {
                    throw new Error("Invalid URL: " + field.key);
                }
            }

            for (var field of fields) {

                var value = field.input
                    ? field.input.value.trim()
                    : getValue(field);

                var existing = records[field.key];

                if (existing && existing.value === value) {
                    continue;
                }

                var row = await SWL_DB.saveHomepage(
                    field.key,
                    value,
                    existing ? existing.$id : null
                );

                records[field.key] = row;
                setValue(field, value);
            }

            var slideCount = wrapper.querySelectorAll(".slide").length;
            var countExisting = records.slide_count;
            records.slide_count = await SWL_DB.saveHomepage(
                "slide_count",
                String(slideCount),
                countExisting ? countExisting.$id : null
            );

            var activeSlideKeys = fields
                .filter(function (field) { return /^slide_\d+_(text|image|url|color)$/.test(field.key); })
                .map(function (field) { return field.key; });

            for (var key of Object.keys(records)) {
                if (/^slide_\d+_(text|image|url|color)$/.test(key) &&
                    activeSlideKeys.indexOf(key) === -1) {
                    await SWL_DB.deleteHomepage(records[key].$id);
                    delete records[key];
                }
            }

            status.textContent = "Changes saved.";

        } catch (error) {
            console.error(error);
            status.textContent =
                "Save failed or partially completed: " +
                error.message;
        } finally {
            save.disabled = false;
            toggle.disabled = false;
        }
    });

    renderEditMode();
    toggle.disabled = true;
    loadHomepage();

})();