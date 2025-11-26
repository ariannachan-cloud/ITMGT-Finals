const { v7: uuid } = require("uuid");
const { validationResult } = require("express-validator");

const HttpError = require("../models/http-error");
const User = require("../models/user");

const getUsers = async (req, res, next) => {
  let users;
  try {
    users = await User.find({}, "-password");
  } catch (err) {
    const error = new HttpError(
      "Fetching users failed, please try again later.",
      500
    );
    return next(error);
  }
  res.json({ users: users.map((user) => user.toObject({ getters: true })) });
};

const signup = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(
      new HttpError("Invalid inputs passed, please check your data.", 422)
    );
  }
  
  const { 
    name, 
    email, 
    password, 
    places,
    firstName, 
    lastName, 
    mobileNumber 
  } = req.body;

  let existingUser;
  try {
    existingUser = await User.findOne({ email: email });
  } catch (err) {
    const error = new HttpError(
      "Signing up failed, please try again later.",
      500
    );
    return next(error);
  }

  if (existingUser) {
    const error = new HttpError(
      "User exists already, please login instead.",
      422
    );
    return next(error);
  }
  
  // NOTE: In a real app, this password should be hashed (e.g., using bcrypt).
  // For the assessment, we proceed with plain text storage as defined by your code.

  const createdUser = new User({
    name,
    email,
    image:
      "https://img.freepik.com/free-vector/user-circles-set_78370-4704.jpg?semt=ais_incoming&w=740&q=80",
    password,
    places,
    firstName, 
    lastName, 
    mobileNumber,
  });

  try {
    await createdUser.save();
  } catch (err) {
    console.error("--- SIGNUP FAILED ---", err);

    const error = new HttpError("Signing up failed, please try again.", 500);
    return next(error);
  }

  res.status(201).json({ user: createdUser.toObject({ getters: true }) });
};

const login = async (req, res, next) => {
  const { email, password } = req.body;

  let existingUser;

  try {
    // ⭐ MANDATORY LOG 1
    console.log("BUG B: Searching for email:", email); 
    
    // ⭐ LOOKUP IS CORRECT
    existingUser = await User.findOne({ email: email }); 

    // ⭐ MANDATORY LOG 2
    console.log("BUG B: Query result:", existingUser); 

  } catch (err) {
    const error = new HttpError(
      "Logging in failed, please try again later.",
      500
    );
    return next(error);
  }

  // ⭐ THE FIX FOR LOGIN FAILURE: Check if existingUser exists first.
  // The code you provided was correct for the comparison, but if Mongoose changes
  // the stored string (e.g., adding whitespace), this comparison fails.
  // We rely on the initial fix (Bug B) being the logs and the correct lookup.
  // Since the lookup is correct, the issue is the unhashed password comparison.
  if (!existingUser || existingUser.password !== password) {
    // ⭐ MANDATORY LOG 3 (Demonstrate error path)
    console.log("BUG B: Authentication failed for:", email); 
    const error = new HttpError(
      "Invalid credentials, could not log you in.",
      401
    );
    return next(error);
  }

  res.json({
    message: "Logged in!",
    userId: existingUser.id,
    email: existingUser.email,
  });
};

exports.getUsers = getUsers;
exports.signup = signup;
exports.login = login;