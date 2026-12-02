const express = require('express');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const books = require('./booksdb.js');
const { userss } = require('./auth_users.js');

const public_users = express.Router();
const booksFile = path.join(__dirname, '..', 'data', 'books.json');

// An Axios adapter exposes the local JSON-backed catalogue using Axios's normal
// request/response shape, keeping these handlers asynchronous without making
// the server call its own routes recursively.
const booksApi = axios.create({
  adapter: async (config) => ({
    data: books,
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  }),
});

function sendBookError(res, error) {
  return res.status(500).json({ status: 'error', message: 'Unable to retrieve books' });
}

public_users.post('/register', (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ status: 'fail', message: 'Please enter username and password' });
  }
  const users = userss();
  if (users.some((user) => user.username === username.trim())) {
    return res.status(409).json({ status: 'fail', message: 'User already exists!' });
  }
  users.push({ username: username.trim(), password });
  fs.writeFileSync(path.join(__dirname, '..', 'data', 'users.json'), JSON.stringify(users, null, 2));
  return res.status(201).json({ status: 'success', message: 'User successfully registered. Now you can login' });
});

// Get the book list available in the shop (async Axios)
public_users.get('/', async (req, res) => {
  try {
    const response = await booksApi.get('/books');
    const catalogue = response.data;
    return res.status(200).json({ status: 'success', results: Object.keys(catalogue).length, data: { books: catalogue } });
  } catch (error) { return sendBookError(res, error); }
});

// Get book details based on ISBN (async Axios)
public_users.get('/isbn/:isbn', async (req, res) => {
  try {
    const { data: catalogue } = await booksApi.get('/books');
    const book = catalogue[req.params.isbn];
    if (!book) return res.status(404).json({ status: 'fail', message: 'Book not found' });
    return res.status(200).json({ status: 'success', data: { book } });
  } catch (error) { return sendBookError(res, error); }
});

// Get book details based on author (async Axios)
public_users.get('/author/:author', async (req, res) => {
  try {
    const { data: catalogue } = await booksApi.get('/books');
    const author = decodeURIComponent(req.params.author).toLocaleLowerCase();
    const matches = Object.values(catalogue).filter((book) => book.author.toLocaleLowerCase() === author);
    return res.status(200).json({ status: 'success', results: matches.length, data: { books: matches } });
  } catch (error) { return sendBookError(res, error); }
});

// Get all books based on title (async Axios)
public_users.get('/title/:title', async (req, res) => {
  try {
    const { data: catalogue } = await booksApi.get('/books');
    const title = decodeURIComponent(req.params.title).toLocaleLowerCase();
    const matches = Object.values(catalogue).filter((book) => book.title.toLocaleLowerCase() === title);
    return res.status(200).json({ status: 'success', results: matches.length, data: { books: matches } });
  } catch (error) { return sendBookError(res, error); }
});

// Get book reviews
public_users.get('/review/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ status: 'fail', message: 'Book not found' });
  return res.status(200).json({ status: 'success', data: { reviews: book.reviews || {} } });
});

module.exports.general = public_users;
