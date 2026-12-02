const express = require("express");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const books = require("./booksdb.js");
const regd_users = express.Router();
const usersFile = path.join(__dirname, "..", "data", "users.json");
const booksFile = path.join(__dirname, "..", "data", "books.json");
const jwtFile = path.join(__dirname, "..", "data", "jwt.json");

const userss = () => {
  try {
    return JSON.parse(fs.readFileSync(usersFile, "utf8"));
  } catch (error) {
    return [];
  }
};
const users = userss();
const isValid = (username) =>
  userss().some((user) => user.username === username);
const authenticatedUser = (username, password) =>
  userss().some(
    (user) => user.username === username && user.password === password,
  );
const saveJWT = (username, jwt_token) =>
  fs.writeFileSync(jwtFile, JSON.stringify({ username, jwt_token }, null, 2));

regd_users.post("/login", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res
      .status(400)
      .json({
        status: "fail",
        message: "Please enter valid username and password",
      });
  if (!authenticatedUser(username, password))
    return res
      .status(401)
      .json({ status: "fail", message: "Invalid username or password" });
  const jwt_token = jwt.sign(
    { username },
    process.env.JWT_SECRET || "fingerprint_customer",
    { expiresIn: "1h" },
  );
  saveJWT(username, jwt_token);
  req.session.username = username;
  req.session.jwt_token = jwt_token;
  return res
    .status(200)
    .json({
      status: "success",
      message: "Logged in successfully",
      token: jwt_token,
    });
});

regd_users.put("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const username = req.session.username;
  const review = (req.body && req.body.review) || req.query.review;
  const book = books[isbn];
  if (!username)
    return res
      .status(401)
      .json({ status: "fail", message: "Authentication required" });
  if (!book)
    return res.status(404).json({ status: "fail", message: "Book not found" });
  if (typeof review !== "string" || !review.trim())
    return res
      .status(400)
      .json({ status: "fail", message: "Review is required" });
  book.reviews = book.reviews || {};
  book.reviews[username] = review.trim();
  fs.writeFileSync(booksFile, JSON.stringify(books, null, 2));
  return res.status(200).json({ status: "success", data: { book } });
});

regd_users.delete("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const username = req.session.username;
  const book = books[isbn];
  if (!username)
    return res
      .status(401)
      .json({ status: "fail", message: "Authentication required" });
  if (!book)
    return res.status(404).json({ status: "fail", message: "Book not found" });
  if (
    !book.reviews ||
    !Object.prototype.hasOwnProperty.call(book.reviews, username)
  ) {
    return res
      .status(404)
      .json({ status: "fail", message: "No review found for this user" });
  }
  delete book.reviews[username];
  fs.writeFileSync(booksFile, JSON.stringify(books, null, 2));
  return res.status(200).json({ status: "success", data: { book } });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
module.exports.userss = userss;
module.exports.authenticatedUser = authenticatedUser;
