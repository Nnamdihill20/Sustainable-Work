# Sustainable Work Lab

A website for Penn State Abington's Sustainable Work Lab.

## Technologies
- HTML
- CSS
- JavaScript
- Appwrite – Database and authentication

## Project Structure
- `assets/` – Images, logos, and graphics
- `css/` – Website styling
- `js/` – JavaScript functionality and database integration
- `pages/` – Additional website pages
- `appwrite/` – Backend configuration and database setup
- `homepage.html` – Main homepage

## Website Pages
- **Home** – Introduction to the lab
- **Repositories** – Research and publication resources
- **Get Connected** – Opportunities and upcoming events
- **Media** – Featured articles and videos
- **Contact Lab** – Contact information and collaborators
- **Surveys** – Lab and external research surveys

## Features
- Centralized Appwrite database
- Administrator login and logout
- Shared authentication across all pages
- Edit Mode for managing website content
- Administrator-only editing permissions
- Publication search and filtering


## Getting Started

1. Clone the repository.

### Using Python

1. Open a terminal in the project folder.
2. Run:

   ```bash
   python3 -m http.server 8000
   ```

3. Open [http://localhost:8000/homepage.html]in your browser.
4. Press `Ctrl+C` in the terminal to stop the server.

### Using VS Code Live Server

1. Open the project folder in VS Code.
2. Install the Live Server extension if needed.
3. Right-click `homepage.html` and select **Open with Live Server**.
4. Open the local address shown in VS Code, such as `http://127.0.0.1:5500/homepage.html`.

## Administrator Access
1. Click **Admin Login**.
2. Enter authorized administrator credentials.
3. Enable **Edit Mode** on the desired page.
4. Modify and save content.
5. Click **Admin Logout** when finished.

## Indepth Editing Guide

### Homepage
Toggle Edit Mode on.

Edit mode allows for the editing of the slides. 
* Allows for image editing by putting the desired image in the assets folder and putting its assets/ImageName in the text box
* Allows for the editing of links and text and slide color
* Allows for leaving a slide blank

Rest of the page's text boxes can be edited.

Press Save Changes button when done.

### Repositiories
Toggle Edit Mode:
* Click Add entry to make a new paper/entry
* Can edit text boxes of title, author, description and date.
* dates should be in the format: month day, year (ex. March 1st, 2026)
* Add tags using dropbox and + button next to it. Remove tags by pressing red x next to them
* Can add and remove hidden keywords that make the entry searchable by those words
* Read Online URL is for website links. Download PDF URL is for linking to pdfs. Can have either or both
* Click save changes when done.
* Can remove an entry by pressing Delete Entry button

### Get Connected
Toggle Edit Mode
* Can add an event using Add Event button next to edit mode.
* Click edit event to edit that event.
* Can edit event title textbox, location, description, image path and url.
* If image is left empty, will default to the date of the event.
* Can select event type from dropdown list or put it in the title
* Can edit date either with calendar button or manually entering
* Same can be done with time
* Click save changes when finished
* Click Delete Event to remove an event
* Events will move to Past Events once the time of the event has passed.

### Media
Toggle Edit Mode
* Can add features article with add article button
* Can add title, description/source, an image url and a link
* Similiarly for videos, currently only works with youtube videos.
* Can delete articles and videos with delete button
* Press save changes after you are done adding or deleting articles or videos

### Contact Lab
Toggle Edit Mode
* Can edit your listed email, where your office is and your office hours.
* Editable description and a place to provide a link to your CV/Resume
* At the bottom you can add other people that are involved witht he lab.
* Can add name, their position, and optionally an image.
* People can be removed with remove button.

### Surveys
Toggle Edit Mode
* Add Survey with button, will prompt whether this is a survey made by the lab or other. This can be changed later if need be
* Each survey has an editable title, a place to put the url, and a description text box for the survey. 
* Click save on the survey when you are done editing
* Each survey can be deleted with the delete button.

### Logging Out
Once you are done with editing, you can sign out of admin mode by clicking admin log out at the top of the screen in the nav bar.