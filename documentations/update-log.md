# Update Log

## 16.09.2026
- Created the project
- Added the project documentation, including the main guide and update log
- Added the first version of the home page

## 24.09.2026
- Updated `App.vue`
- Fixed a bug that prevented movies from appearing on the website
- Fixed a database synchronization issue that prevented changes from appearing on the website

## 26.09.2026
- Renamed the website to 'Bradar Cinema'
- Updated the fonts and made other minor changes
- Centered the buttons in movie lists
- Fixed a database configuration issue that prevented NestJS and npm from accessing the database after changes to `docker-compose.yml`
- Improved performance

## 01.10.2026
- Fixed an issue with navigating between pages
- Updated `README.md`
- Added Faker movie generation, updating, and management
- Added movie ratings, descriptions, and creators
- Added detailed information for each movie
- Improved performance and fixed npm policy issues that prevented npm and Vite from running
- Added the 'Top Movies' category

## 06.10.2026
- Added a 'Manage Faker Movies' chapter to `guide.md`
- Created the first prototype of the seat-selection page; it is still under construction

## 08.10.2026
- Added a feature to display full movie descriptions and trailers
- Updated `App.vue` and brought the description window from b2test into the main project
- Added a movie editor that lets you change movie descriptions in developer mode (`npm run dev`)
- Configured the movie editor to be available in developer mode and hidden or removed in build and regular modes

## 13.10.2026
- Polished `guide.md` and `README.md` to make them easier to read
- Simplified the explanations in `README.md`
- Added the ability to add movies
- Added the ability to delete movies
- Fixed faker movie generation
- Made it easier to delete generated movies using the visual **Movie Editor** (Edit Movie) button
- Added a banner browser for browsing banner files

## 14.10.2026
- Added a 'Buy tickets' option to the header
- Added cinemas to the project
- Added the ability to choose a movie, cinema, time, and seats when booking tickets
- Added a checkout page that displays the user's selections (still under construction)
- Refreshed the cinema website design
- Updated the styles across all pages
- Added a launcher to make it easier to start build or developer mode
- Optimized the code
- Fixed button margins and padding
- Updated the occupied-seat generation logic

## 15.10.2026
- Updated and fixed the movie card design
- Added an option to edit occupied seats on the 'Buy tickets' page
- Updated the header to improve navigation
- Fixed an issue where new movies did not get screenings after running `npm run movies:generate`

## 16.10.2026
- Added an empty 'About Us' page

## 18.10.2026
- Fixed a router issue that prevented links from displaying correctly
- Fixed a bug where more than three roles would break a movie card on the home page
- Fixed fonts and colors on the seat-selection and checkout pages
- Updated `README.md`
- Adjusted the remaining colors and removed the fixed color setting
- Added dark and light modes
- Added banner switching with a 5.5-second transition and banner navigation buttons
- Added information to the 'About Us' page
- Fixed a checkout script
- Fixed launcher timeouts and added support for macOS, Linux, and Windows

## 20.10.2026
- Added the ability to add, edit, and delete banners on the home page in developer mode (`npm run dev`)
- Added database storage for banners and a `banners` folder in the backend
- Added a genre filter for sorting movies
- Changed the movie card layout from `auto-fit` to `auto-fill`
- Updated the launcher interface and added support for the system's dark or light theme

## 21.10.2026
- Added more information about the subscription card to the Club page
- Updated the footer layout
- Added a handmade club card to the Club page
- Fixed an issue with paragraph text alignment

## 22.10.2026
- Turned the 2D club card into a 3D spinning card
- Added favicon icons to the website
- Organized assets in the `assets` folder
- Moved `main.js` and `router.js` into the `services` folder
- Added a Club Card application form
- Added information about Bradar Club card membership levels
- Connected the Club page and application form to `router.js`
- Updated the 'See movies' button and fixed an issue that prevented it from working
- Fixed the 'Join the club and Register' button redirecting to the home page (Bug #1)
- Improved launcher safety by preventing edits in build mode (Bug #2)
- Fixed project routing by moving all routes from `App.vue` to `router.js` (Bug #2)

## 25.10.2026
- Moved all `<style></style>` sections from `.vue` files into separate `.css` files (Improvement #13)
- Fixed an issue where built-in movies were duplicated after their posters were changed by adding a `seedKey` to each built-in movie (Bug #4)
- Fixed overlapping screenings in the same hall by checking time-slot availability (Bug #5)
- Rewrote all screening times to reflect the updated screening logic
- Deleted `guide.md` because it duplicated content from `README.md` (Improvement #16)

## 26.10.2026
- Fixed an issue where past screenings could be displayed and booked by checking screening times and filtering results in **findAll()** (Bug #6)
- Added a clock to `SeatPicker.vue`, shown when choosing a movie and screening
- Added launchers for Linux and macOS (Bug #7)
- Updated and expanded `README.md` with new information and instructions (Bug #7)
- Fixed an issue where the backend started before MySQL was ready by adding a health check to `docker-compose.yml` and making the launchers wait for the database (Bug #7)

## 27.10.2026
- Fixed some grammar mistakes with AI assist in `README.md` and `update-log.md` files (I know, I am lazy)
- Ordered the backend loading at first place, so the frontend loading requires fully loaded backend before
- Restored Build Mode protection in the Windows, Linux, and macOS launchers by explicitly disabling editing
- Hid SQL debug queries in Build Mode while keeping errors and startup messages visible

## 28.10.2026
- Fixed some color issues in the website with the light theme
- Added the Windows launcher feature: when the frontend and backend terminal windows are fully loaded they minimizes after
- Made the Vite link automatically opens the website after the frontend loading
- Improved Linux and macOS launchers (IMPORTANT!!! I don't know if they work properly on Linux, because I don't have any devices with Linux, macOS launcher was tested in MacBook Air from late 2014)
- Added theaters information in the 'About Us' page (Not finished)
- Fixed an issue with macOS launcher when the developer mode was recognized as the close button
- Added the SRS (Software Requirements Specification) document into the project

## 29.10.2026
- The backend deadline waiting time has been increased from 2 to 5 minutes (if it is not responsing for a long time)
- Added search bar to find movies much faster in estimated time.
- Improved club card registration: added a choice between digital and physical cards for flexability and durability.
- A linux and macOS launchers have been fixed: the problem was that the linux launcher hasn't found linux terminal for vite frontend, but the backend works with only xterm terminals. in macOS launcher, it didn't minimize windows.
- In about us we expanded the main information and added pictures to all cinemas.
- Added coordinates where all cinemas are located.
- Added full mobile device's support, now you can use our websites in iPhones, Android phones and tablets. All buttons and other small ditches were fixed and fully modernized for mobile devices. 
- Added rating system in movie's description and also rating shows outside of the window (in movie cards)
- Added new theaters folder for the pictures.  

## 30.10.2026
- Added new SRS documentation as md file
- Added new Vouncher page for the gift card, best offers, deals for families etc
- Moved add banner button to banners to not be misunderstood.
- Added new Choose showtime button for movie windows to make for users and for client more comfort
- Improved genre category style 

## 16.11 - 18.11.2026
- Made GET movies active returns to have playable active movies only
- Added migration system and removed old updateSchema to not have any problems with saved databases
- Upgraded voucher menu, which has already base with cards, vouchers and special seasonal tickets
- Added edit, add and delete voucher cards for seasonal and special categories. For the main category is useless and will be always the same as now.
- Added Edit banner for voucher banners
- Also there is more than 1 banner at least in the voucher page
- Fixed migration system for adding vouchers (when you wanted to add a new voucher, page showed an internal server error 500 )
- Added search bar for vouchers and hid movie search bar from other page where is unnecessary.
- Added background music for site
- Added intro for our site (The start intro button will appear if browser will block an automatic load)

## 19.11.2026
- Fixed migration error project can't run
- Refreshed the Project Structure in the SRS documentation

## 24.11.2026
- Refreshed the Windows and Linux launcher mode-selection screens
- Changed the Windows launcher to a blue color theme and added an exit message
- Fixed command-shell parsing of the Windows exit message
- Shortened the launcher note so it fits visibly in the window
- Improved voucher-page mobile layout 
- Aligned voucher text banner with the header 
- Made banner buttons better for the main and voucher pages 
- Added developer-only image editing for current vouchers
- We wrote in Forms: we made an optimization for voucher page which will improve its further usage and made it much better for design.
- Added new test cases and described into SRS documentation
- Replaced movie and banner input checks with NestJS DTO validation
- Shared image upload validation and limits between posters and banners
- Made `GET /movies/:id` return the same movie data as `GET /movies`

## 26.11.2026
- Added settings button and settings page for accessibilities
- Added new features for accessible use
- Added arrow-key navigation to make usable our site with keyboard
- Added color display mode, now you can invert colors if you have colorblind and its difficult to see in normal mode
- Improved text for better look in every page
- Made intro run automatically (you can skip intro if you don't want to wait)
- Improved page zooming up to 400% (it works like in mobile phones)
- Made skip intro button more transparent to merge it with transparent background (not fully 100% transparent, you still can see it properly) 
- Made optimization for pages to have the same font 
- Fixed a header buttons
- Added developers avatars in the 'About Us' page  

## 30.11.2026
- Added categories intro movie page; each category has its own personal content:
  - Top Movies (shows top 5 best movies by rating)
  - Genres (shows movie folders by genre)
  - Classic movies (shows vintage movies since 1980s )
  - Gift Vouchers (recommends and shows a recommended vouchers)
- Reinforced main page design and made it much easier to understand
- Fixed search bar. When you searched movies, it didn't show movies in page. 

## 01.12.2026
- Added k6 screenings load testing
- Implemented k6 into the project
- Fixed search bar for vouchers
- Made two database load tests with the mysqlslap tool, which it checks the load for a given number of users, based on 10,000 requests, with and without indexes

## 02.12.2026
- Added my photoshop pictures into vouchers 
- Added all pictures for voucher page
- Changed picture sizes in voucher cards
- Changed file path info in k6.md documentation (there was an old information about location of the k6 file)
- One letter has been changed in k6 documentation
- Added transactions with QR-code system and email sending. 
- Also your tickets saves into the database and you can see them by clicking button with user icon

## 03.12.2026
- Added Bradar Cinema CLI for faster and easier project run
- Added Bradar Cinema CLI functionality for all launchers and modified 'bc stop' command

## 06.12.2026
- Fixed an issue with favicon
- Changed launching the project via the VSC terminal again, rather than in separated terminals
- Removed automatic minimization of backend and frontend terminal windows

## 07.12.2026
- Added bc.js console launcher into .gitignore file
- Remade README.MD in paragraph (How to setup the project)
- Added animations for accordions in Bradar Club page
- Added accordions for paragraph in Bradar Club page
- Added more information and explanation aboout the Card and its functionality
- Fixed text alignes for each title in Bradar Club page

## 08.12.2026
- Packed all documentations into their new folder 'Documentation'
- Changed the information on README.MD file
- Added voucher images to the gift voucher cards on the main page
- To run qr code system correctly with security ticket scanning, we made a server more open locally by using same Wi-Fi/LAN IP Address: Local Hosting.
- Fixed session time offers
- Made an optimization to the loading times in backend database
- Updated and fixed merge conflict that cause migration system to be malfunctioned. 
- Fixed an issue with migrations: Console said that migration was created and loaded successfully, but at the same time didn't create migration.
- Made some small frontend changes in design and removed a vertical line from Bradar Club page. 

## 09.12.2026 
- Add voucher images to the main menu to hide a placeholder there
- Added rating system back to all movie cards
- Set default Faker movies generation quantity to 100 movies
- Fixed accebility in 400% zoom
- Added search bar into Buy Tickets page

## 10.12.2026
- Added QR-code span function into vouchers; now you can scan your qr code and go to the tickets page on your device
- Fixed card TypeError in checkout backend
- Syncronized ticket expiration to real date and time
- Connected randomized seats with booked seats together
- Connected ticket database to seats and save already purchased seats for optimization
- Add original English localization back to tickets page
- Fixed session regenaration conflicts between save and generator

## 11.12.2026
- Added extra page with Easter Egg
- Fixed icon in music button

## 13.12.2026
- Extended Bradar Cinema Software CLI with 3 new commands: bc docker, bc restart & bc switch
- Made e-mail ticket sender with embedded QR-code 
- Updated 'Bradar Club' page with some info about Bradar Club
- Refreshed 3D spinning card
- Updated receipt page after the transaction
- Made some visual fixes
- Added New Bradar Cinema startup screen
- In settings, you now can choose between the old and new startup
- Added categories in setting menu.
- Added music volume mixer with an option to switch music
- Upgraded Bradar Club Registration design
- Added local player settings to save mute/play state. 
- Made small graphical changes

## 15.12.2026 
- Fixed migration system (again) for old laptops.
- Added dependecies to the project's database for better optimization
- BC.js launcher now receives full database information from its own path
- Moved feature list as separate file
- Made small optimization changes

## 16.12.2026
- Changed menu theme placeholder
- Added checkmark for intro settings to hide the intro if is not needed for user.
- Added VIP seats and Double seats for the seat selection; Now you can buy VIP seats and double seats
- Recreated and improved migration system for seats and other changes
- Replaced seats into right places. Before they were in different directions and stayed misplaced
- Fixed occupied seats editor for new seats
- Fixed Occupy All function to full functional
- Added shopping cart and developed payment system from card with buttons. For now it works only for movies
- Assigned a consistent language to each cinema hall and improved hall rotation while preserving scheduled showtimes where capacity allows.
- Added a button to clear my past screenings permanently

## 17.12.2026
- Changed 'scripts' folder path in the project
- Changed 'launchers' folder path in the project
- Moved `update-log.md` file into the 'documentations' folder

## 18.12 - 19.12.2026
- Added release date in view and moved VIP positions to the last column
- Syncronized release date to the classic movies from 1970 to 2005
- Added new localisation files
- Tested new scripts for running
- Added new i18n extension for localisation
- Added and linked 5 localisation files in 5 languages: Polish, Latvian, Russian, Estonian and English
- Recompiled English language into json file
- Completed Russian translation in 50%
- Fixed seats in seat selection 

## 20.12.2026
- Added a full supported port range for other systems in backend. The stock port is 3000, but if your port range on your PC is 2775 to 3095, it automatically turns it to 3100 or higher
- Fully completed Russian translation in 100% (only movie database is in English)
- Corrected grammatical errors for Russian translation and English Translation
- Added to the Bradar Club page a fully functional Application Form that now can send to E-mail an information that the Card is preparing
- Added new page for the Application Form and thankful message for people, who is forming a card
- Added age rating and remade migration for faker generation and age rating
- Made some graphical changes  
- Changed header flexability with some icons changes

## 21.12.2026
- Fully completed Latvian translation in 100%
- Corrected grammatical errors for Latvian translated pages
- Added primetime screenings and upgraded database for the primetime lists
- Changed screening design for every screening window
- Fixed search movie and voucher bars and aligned it to the center
- Added promocode entering as layout (in development)

## 23.12.2026
- Created new Admin Panel folder for services and staff
- Added new Files for admin panel development
- Created Admin launcher for admins only (separated from the original launcher for safety)
- Created login and registration page for staff and linked to the database
- Created Administration panel page for checking tickets by code
- Added a dashboard for admin panel
- Now in admin panel you can see all tickets with code and is it expired or valid
- Made a redesign for panel
- Added ticket management with validation and deletion
- QR ticket checks now report tickets already used by staff
- Added categories to tickets
- Added Date/Time into dashboard and Main Tools Category
- Added Bradar Club page into Admin Panel with approve and rejection; member codes generates by the database after form has been sent
- Added new command in bc.js to open Admin Panel

## 24.12.2026
- Added a full supported port range for other systems in frontend. The stock port is 5173/4173, but EACESS can provide you an error that refuses to use those blocked ports. So it will automatically change to other accessible ports
- An improved security update for panels that has;
    - Fully functional IP link with a separate pages (admin panel)
    - Added for Administrator an Employee page. Only for developers and administrator
    - Registration as Employee is providing by Administrator by generating invitation as link
    - Other accessible functions can be separated and hidden between Administrator and Employee (other levels)
    - Other levels of deletion, approving and rejection for Employees. An Administrator has all access to functions
    - Now a user cannot open admin's page by typing in URL /admin/login or /admin
    - Only developers has an access to the admin panel for further development and setting
- Added connection to the email receiver for approve Bradar Club membership by sending a message to user
- Added connection to the email receiver for rejection Bradar Club membership by sending a message to user
- Also you can comment a reason why you had to reject a membership
- Impoved email message receiving for Bradar Club Card system
- Added button Clear rejected for clearing old rejected application forms from admin's database
- Added button Clear expired and used for clearing expired tickets and also used tickets

## 26.12.2026
- Upgraded redesign for admin panel that fixed small issues like buttons and names
- Added access manager for Manager role to control staff role
- Added new roles and divided by levels, such as: 
   - Manager: Full Admin control in panel; can regular all roles, update and add new promocodes and also work with all functions.
   - Administrator: Almost the same as Manager but with several changes; you cannot change roles for admins and managers, only for employees. 
   - Employee: A regular panel user that controls tickets, vouchers, and all simple stuff. Cannot change any role and no access to promocode editor.
- Added promocode system: you can now add, edit or delete promocodes. And also works with date and time and how many times customers could use promocodes
- Change database structure and added new database files for Admin Panel, Vouchers and Promocodes
- Added promocode deletion button
- Updated migrations
- Redesigned receipt and more information about the purchase
- Added voucher system: same functions as is in ticket system, almost no changes, except vouchers instead of tickets
- Updated admin's manual for staff

## 28.12.2026
- Refreshed the README.md file
- Added fully translated Estonian and Polish languages (The translation still might not be perfect and might contains some grammar mistakes!)
- Fixed some translation mistakes (Same with the previous point)