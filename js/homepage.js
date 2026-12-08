(function () {

    var editMode = false;
    var loaded = false;
    var fields = [];
    var records = {};

    var toggle = document.getElementById("homepage-edit-toggle");
    var save = document.getElementById("homepage-save");
    var status = document.getElementById("homepage-status");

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

            addField("slide_" + i + "_text",
                slide.querySelector(".slide-text"));

            addField("slide_" + i + "_image",
                slide.querySelector(".slide-img"), "src");

            addField("slide_" + i + "_url",
                slide.querySelector(".slide-link"), "href");
        });

    // Read a field's current value
    function getValue(field) {
        if (field.attribute) {
            return field.element.getAttribute(field.attribute) || "";
        }

        return field.element.textContent.trim();
    }

    // Allow only HTTP/HTTPS or relative URLs
    function validURL(value) {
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
        if (field.attribute) {
            if (value && validURL(value)) {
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

                var field = fields.find(function (f) {
                    return f.key === row.key;
                });

                if (field) {
                    setValue(field, row.value || "");
                }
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

        fields.forEach(function (field) {

            if (!field.attribute) {
                field.element.contentEditable =
                    editMode ? "true" : "false";

                field.element.style.outline =
                    editMode ? "1px dashed #b89b55" : "";

                return;
            }

            // Add input fields for images and links
            if (editMode && !field.input) {

                var input = document.createElement("input");

                input.type = "text";
                input.value = getValue(field);
                input.placeholder = field.attribute === "src"
                    ? "Image URL"
                    : "External URL";

                input.style.width = "100%";
                input.style.marginTop = "5px";

                field.element.insertAdjacentElement(
                    "afterend", input
                );

                field.input = input;

            } else if (!editMode && field.input) {
                field.input.remove();
                field.input = null;
            }
        });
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

                if (field.attribute && !validURL(value)) {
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