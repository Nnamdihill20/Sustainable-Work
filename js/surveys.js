

document.addEventListener("DOMContentLoaded", function () {

    const labSurveyList = document.querySelector("#lab-h + .survey-list");
    const otherSurveyList = document.querySelector("#other-h + .survey-list");

    if (!labSurveyList || !otherSurveyList) {
        console.error("Survey lists could not be found.");
        return;
    }

    let surveys = [];
    let editMode = false;

    // Edit controls
    const controls = document.createElement("div");
    controls.className = "result-line";

    controls.innerHTML = `
        <span id="survey-count" aria-live="polite">0 surveys</span>
        <button type="button" id="survey-clear" class="link-btn" hidden>
            Clear search and filters
        </button>
        <button type="button" id="toggle-edit" class="btn btn-light">
            Edit Mode: OFF
        </button>
        <button type="button" id="add-survey" class="btn btn-light" hidden>
            Add Survey
        </button>
        <span id="survey-status" role="status"></span>
    `;

    const filterPanel = document.getElementById("survey-filter-panel");
    const pageHeader = document.querySelector(".page-head");

    if (filterPanel) {
        filterPanel.insertAdjacentElement("afterend", controls);
    } else if (pageHeader) {
        pageHeader.insertAdjacentElement("afterend", controls);
    }

    // based off repo search functionality
    const searchForm = document.getElementById("survey-form");
    const searchInput = document.getElementById("survey-q");
    const filterToggle = document.getElementById("survey-filter-toggle");
    const sectionSelectFilter = document.getElementById("survey-section");
    const sortSelect = document.getElementById("survey-sort");
    const emptyMessage = document.getElementById("survey-empty");
    const clearButton = document.getElementById("survey-clear");
    const countLabel = document.getElementById("survey-count");

    function setFilterPanel(open) {
        if (!filterPanel || !filterToggle) return;
        filterPanel.hidden = !open;
        filterToggle.setAttribute("aria-expanded", String(open));
    }

    function sectionOf(survey) {
        return survey.section.trim().toLowerCase() === "other" ? "Other" : "Lab";
    }

    function searchTextOf(survey) {
        return [survey.title, survey.note, survey.section].join(" ").toLowerCase();
    }

    // Fill the search box and filters from the page address
    (function readUrlParams() {
        const params = new URLSearchParams(window.location.search);
        if (searchInput && params.get("q")) searchInput.value = params.get("q");
        if (sectionSelectFilter && params.get("section")) {
            sectionSelectFilter.value = params.get("section");
            setFilterPanel(true);
        }
        if (sortSelect && params.get("sort")) {
            sortSelect.value = params.get("sort");
            setFilterPanel(true);
        }
    })();

    const toggleButton = document.getElementById("toggle-edit");
    const addButton = document.getElementById("add-survey");
    const statusMessage = document.getElementById("survey-status");

    if (!toggleButton || !addButton || !statusMessage) {
        console.error("Survey controls could not be found.");
        return;
    }

    SWL_DB.showAdminControl(toggleButton);

    function applySurveyButtonStyle(button, leftMargin) {
        if (!button) return;
        button.className = "btn btn-light";
        button.style.marginLeft = leftMargin;
        button.style.fontWeight = "700";
        button.style.borderRadius = "999px";
        button.style.borderWidth = "2px";
    }

    applySurveyButtonStyle(toggleButton, "0px");
    applySurveyButtonStyle(addButton, "0px");

    // Retrieve surveys from Google Sheets
    // Retrieve surveys from Appwrite
    async function loadSurveys() {

        statusMessage.textContent = "Loading surveys...";

        try {
            const data = await SWL_DB.listSurveys();

            surveys = data.map(function (survey) {
                return {
                    id: survey.$id,
                    title: survey.title || "",
                    url: survey.url || "",
                    section: survey.section || "Lab",
                    note: survey.note || "",
                    order: Number(survey.order) || 0
                };
            });

            renderSurveys();

            statusMessage.textContent = "";

            return true;

        } catch (error) {
            console.error("Error loading surveys:", error);

            statusMessage.textContent =
                "Could not load surveys from Appwrite.";

            return false;
        }
    }

    // Display surveys in their appropriate sections
    function renderSurveys() {

        labSurveyList.innerHTML = "";
        otherSurveyList.innerHTML = "";

        const query = searchInput ? searchInput.value.trim() : "";
        const words = query.toLowerCase().split(/\s+/).filter(Boolean);
        const sectionFilter = sectionSelectFilter ? sectionSelectFilter.value : "";
        const sortBy = sortSelect ? sortSelect.value : "default";

        const matchingSurveys = surveys.filter(function (survey) {
            if (sectionFilter && sectionOf(survey) !== sectionFilter) {
                return false;
            }

            const text = searchTextOf(survey);
            return words.every(function (word) {
                return text.indexOf(word) !== -1;
            });
        });

        const sortedSurveys = matchingSurveys.sort(function (a, b) {
            if (sortBy === "title") {
                return a.title.localeCompare(b.title);
            }

            if (a.section !== b.section) {
                return a.section.localeCompare(b.section);
            }

            return a.order - b.order;
        });

        // Hide a section when it is filtered out or has no matches
        const labCount = sortedSurveys.filter(function (s) { return sectionOf(s) === "Lab"; }).length;
        const otherCount = sortedSurveys.length - labCount;
        const filtering = Boolean(words.length || sectionFilter);

        labSurveyList.closest("section").hidden = filtering && labCount === 0;
        otherSurveyList.closest("section").hidden = filtering && otherCount === 0;

        if (emptyMessage) emptyMessage.hidden = !(filtering && sortedSurveys.length === 0);

        if (clearButton) clearButton.hidden = !filtering;

        if (countLabel) {
            const bits = [];
            if (query) bits.push("matching \u201c" + query + "\u201d");
            if (sectionFilter) bits.push("in " + (sectionFilter === "Other" ? "Other relevant surveys" : "Lab surveys"));
            countLabel.textContent = sortedSurveys.length +
                (sortedSurveys.length === 1 ? " survey" : " surveys") +
                (bits.length ? " " + bits.join(" ") : "");
        }

        try {
            const next = new URLSearchParams();
            if (query) next.set("q", query);
            if (sectionFilter) next.set("section", sectionFilter);
            if (sortBy !== "default") next.set("sort", sortBy);
            const qs = next.toString();
            window.history.replaceState(null, "", qs ? "?" + qs : window.location.pathname);
        } catch (error) {}

        sortedSurveys.forEach(function (survey) {

            const listItem = document.createElement("li");
            listItem.className = "survey-item";

            if (editMode) {
                listItem.appendChild(createEditForm(survey));
            } else {
                listItem.appendChild(createSurveyLink(survey));
            }

            if (survey.section.trim().toLowerCase() === "other") {
                otherSurveyList.appendChild(listItem);
            } else {
                labSurveyList.appendChild(listItem);
            }

        });
    }

    // Normal survey link
    function createSurveyLink(survey) {

        const link = document.createElement("a");

        link.className = "survey";
        link.href = survey.url || "#";
        link.target = "_blank";
        link.rel = "noopener";

        const title = document.createElement("span");
        title.className = "survey-title";
        title.textContent = survey.title;

        const note = document.createElement("span");
        note.className = "survey-note";
        note.textContent = survey.note;

        link.appendChild(title);
        link.appendChild(note);

        if (!survey.url) {
            link.addEventListener("click", function (event) {
                event.preventDefault();
            });
        }

        return link;
    }

    // Survey editing form
    function createEditForm(survey) {

        const container = document.createElement("div");
        container.className = "survey-editor";

        function createField(labelText, control) {
            const label = document.createElement("label");
            label.className = "survey-editor-field";
            label.style.display = "grid";

            const caption = document.createElement("span");
            caption.className = "survey-editor-label";
            caption.textContent = labelText;

            label.appendChild(caption);
            label.appendChild(control);

            return label;
        }

        const titleInput = document.createElement("input");
        titleInput.type = "text";
        titleInput.placeholder = "Survey title";
        titleInput.value = survey.title;

        const urlInput = document.createElement("textarea");
        urlInput.rows = 2;
        urlInput.placeholder = "https://example.com";
        urlInput.value = survey.url;

        const sectionSelect = document.createElement("select");

        sectionSelect.innerHTML = `
            <option value="Lab">Lab surveys</option>
            <option value="Other">Other relevant surveys</option>
        `;

        sectionSelect.value = survey.section;

        const noteInput = document.createElement("textarea");
        noteInput.rows = 4;
        noteInput.placeholder = "Add a short description";
        noteInput.value = survey.note;

        const saveButton = document.createElement("button");
        saveButton.type = "button";
        saveButton.className = "btn btn-light survey-save";
        saveButton.textContent = "Save";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "btn survey-delete";
        deleteButton.textContent = "Delete";

        saveButton.addEventListener("click", async function () {

            const updatedData = {
                title: titleInput.value.trim(),
                url: urlInput.value.trim(),
                section: sectionSelect.value,
                note: noteInput.value.trim(),
                order: survey.order
            };

            if (!updatedData.title) {
                alert("Please enter a survey title.");
                return;
            }

            if (updatedData.url) {
                try {
                    const parsedURL = new URL(updatedData.url);

                    if (!["http:", "https:"].includes(parsedURL.protocol)) {
                        throw new Error();
                    }

                } catch (error) {
                    alert("Please enter a valid HTTP or HTTPS URL.");
                    return;
                }
            }

            await sendRequest({
                action: "update",
                id: survey.id,
                updated_data: updatedData
            });

        });

        deleteButton.addEventListener("click", async function () {

            if (!confirm("Are you sure you want to delete this survey?")) {
                return;
            }

            await sendRequest({
                action: "delete",
                id: survey.id
            });

        });

        const fields = document.createElement("div");
        fields.className = "survey-editor-fields";
        fields.style.display = "flex";
        fields.style.flexDirection = "column";
        fields.appendChild(createField("Survey title", titleInput));
        fields.appendChild(createField("Survey URL", urlInput));
        fields.appendChild(createField("Section", sectionSelect));
        fields.appendChild(createField("Description", noteInput));

        const actions = document.createElement("div");
        actions.className = "survey-editor-actions";
        actions.appendChild(saveButton);
        actions.appendChild(deleteButton);

        container.appendChild(fields);
        container.appendChild(actions);

        return container;
    }

    // Send updates to Google Apps Script
    // Send updates to Appwrite
    async function sendRequest(payload) {

        statusMessage.textContent = "Saving changes...";

        try {
            if (payload.action === "create") {
                await SWL_DB.createSurvey(payload.section);

            } else if (payload.action === "update") {
                await SWL_DB.updateSurvey(
                    payload.id,
                    payload.updated_data
                );

            } else if (payload.action === "delete") {
                await SWL_DB.deleteSurvey(payload.id);

            } else {
                throw new Error("Invalid action.");
            }

            if (await loadSurveys()) {
                statusMessage.textContent = "Changes saved.";
            } else {
                statusMessage.textContent =
                    "Changes saved, but could not reload surveys.";
            }

        } catch (error) {
            console.error("Error saving survey:", error);

            statusMessage.textContent =
                "Could not save changes.";
        }
    }

    // Add a new survey
    addButton.addEventListener("click", async function () {

        const section = prompt(
            "Which section should this survey go in? Enter Lab or Other.",
            "Lab"
        );

        if (section === null) return;

        const selectedSection = section.trim().toLowerCase();

        if (selectedSection !== "lab" && selectedSection !== "other") {
            alert("Please enter either Lab or Other.");
            return;
        }

        await sendRequest({
            action: "create",
            section: selectedSection === "other" ? "Other" : "Lab"
        });

    });

    // Toggle Edit Mode
    toggleButton.addEventListener("click", function () {

        editMode = !editMode;
        
        statusMessage.textContent = "";
        
        if (editMode) {
            toggleButton.textContent = "Edit Mode: ON";
            toggleButton.className = "btn btn-light";
            toggleButton.style.backgroundColor = "#ffc107";
            toggleButton.style.color = "#000";
            toggleButton.style.borderColor = "#ffc107";
        } else {
            toggleButton.textContent = "Edit Mode: OFF";
            toggleButton.className = "btn btn-light";
            toggleButton.style.backgroundColor = "";
            toggleButton.style.color = "";
            toggleButton.style.borderColor = "";
        }

        addButton.className = "btn btn-light";
        addButton.hidden = !editMode;

        renderSurveys();

    });

    // Search and filter events
    if (searchForm) {
        searchForm.addEventListener("submit", function (event) {
            event.preventDefault();
            renderSurveys();
        });
    }
    if (searchInput) searchInput.addEventListener("input", renderSurveys);
    if (sectionSelectFilter) sectionSelectFilter.addEventListener("change", renderSurveys);
    if (sortSelect) sortSelect.addEventListener("change", renderSurveys);
    if (filterToggle) {
        filterToggle.addEventListener("click", function () {
            setFilterPanel(filterPanel.hidden);
        });
    }
    if (clearButton) {
        clearButton.addEventListener("click", function () {
            if (searchInput) searchInput.value = "";
            if (sectionSelectFilter) sectionSelectFilter.value = "";
            renderSurveys();
            if (searchInput) searchInput.focus();
        });
    }

    // Initial load
    loadSurveys();

});