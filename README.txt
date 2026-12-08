# FindIt – Lost and Found Management System

## 1. Project Overview

FindIt is a web-based Lost and Found Management System designed to help people report, search for, and recover lost belongings. The application provides a common platform where users can publish details about items they have lost or found, making it easier for the rightful owners to identify and recover their belongings.

The main purpose of this project is to simplify the process of finding missing items by providing an organized and user-friendly digital platform.

## 2. Objectives

- To provide a centralized platform for lost and found item reports.
- To help users search for missing belongings.
- To allow users to report both lost and found items.
- To make communication between item owners and finders easier.
- To maintain organized records of reported items.
- To provide a simple and responsive user interface.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Creates the structure of the application. |
| CSS3 | Handles styling, layout and responsive design. |
| JavaScript | Implements application functionality and user interactions. |
| LocalStorage | Stores reports and user profile information in the browser. |

## 4. Main Features

### 4.1 Home Page
Provides an introduction to the application, navigation options and a summary of reported items.

### 4.2 Report Lost Item
Users can submit details about belongings they have lost, including:
- Item name
- Category
- Description
- Last seen location
- Date
- Contact information
- Item photograph

### 4.3 Report Found Item
Users can report items they have found by providing relevant information and contact details.

### 4.4 Browse Items
Displays reported lost and found items in an organized card-based layout.

### 4.5 Search and Filter
Users can search for items using keywords and filter reports based on item category and report status.

### 4.6 Item Details
Users can view detailed information about a reported item, including its description, location, date and reporter contact information.

### 4.7 User Profile
Provides a basic demonstration of user registration and sign-in functionality.

### 4.8 Manage Reports
Users can edit or delete their own reports and mark items as recovered.

### 4.9 Responsive Design
The application adjusts its layout to work on desktop computers, tablets and mobile devices.

## 5. Application Workflow

1. A user opens the FindIt application.
2. The user reports a lost item or an item they have found.
3. The application stores the report in browser LocalStorage.
4. Other users can browse, search and filter available reports.
5. Users can view item details and contact the person who submitted the report.
6. Once an item is recovered, the report owner can update its status.

## 6. Project Structure

```text
FindIt/
│
├── index.html
│   └── Main application structure
│
├── style.css
│   └── Application design and styling
│
├── script.js
│   └── Application functionality
│
└── README.md
    └── Project documentation
```

## 7. How to Run the Project

1. Download or clone the project.
2. Extract the project files.
3. Open the project folder.
4. Open `index.html` in a web browser.
5. Start using the Lost and Found application.

No additional software installation or server configuration is required for the current frontend version.

## 8. Storage and Data Management

The application uses browser LocalStorage to save reported items and basic user profile information. This allows the information to remain available after refreshing or reopening the application in the same browser.

**Note:** This is a frontend prototype. Data is stored locally and is not shared between different users or devices. The demonstration login does not provide secure authentication.

## 9. Future Enhancements

The application can be extended with the following features:

- Backend integration using Python FastAPI.
- PostgreSQL database for centralized data storage.
- Secure user authentication and authorization.
- Real-time notifications when matching items are reported.
- Image-based item matching.
- Administrative dashboard for managing reports.
- Location-based item searching.
- Cloud image storage.
- Verification before an item is handed over to another person.

## 10. Conclusion

FindIt provides a simple and organized solution for managing lost and found belongings. By bringing lost item reports and found item information together on a single platform, the application helps users communicate and recover their belongings more efficiently.

The project demonstrates the use of HTML, CSS and JavaScript to develop an interactive and responsive web application, with opportunities for future backend and database integration.
