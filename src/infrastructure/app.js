const express = require('express');
const path = require('path');
const { createSessionMiddleware } = require('./middleware/sessionMiddleware');
const { createRouter } = require('../presentation/routes/router');
const homeController = require('../presentation/controllers/homeController');
const { createRestaurantController } = require('../presentation/controllers/restaurantController');
const errorHandlers = require('./errors/errorHandlers');

const { createGetRestaurantByIdUseCase } = require('../application/usecases/getRestaurantByIdUseCase');
const { createGetAllRestaurantsUseCase } = require('../application/usecases/getAllRestaurantsUseCase');
const { createUpdateRestaurantUseCase } =require('../application/usecases/updateRestaurantUseCase');
const mongooseRestaurantRepository = require('./persistence/mongooseRestaurantRepository');

const { createSearchRestaurantsUseCase } = require('../application/usecases/searchRestaurantsUseCase');
const mongooseUserRepository = require('./persistence/mongooseUserRepository');

const { createUserUseCase } = require('../application/usecases/createUserUseCase');
const { createUserController } = require('../presentation/controllers/userController');

const { createRestaurantUseCase } = require('../application/usecases/createRestaurantUseCase');

const passport = require('passport');
const { configurePassport } = require('./auth/passportConfig');

const { createAuthController } = require('../presentation/controllers/authController');

const { createUpdateAccountUseCase } = require('../application/usecases/updateAccountUseCase');


const restaurantCreationUseCase =
    createRestaurantUseCase(mongooseRestaurantRepository);

const getRestaurantByIdUseCase =
    createGetRestaurantByIdUseCase(mongooseRestaurantRepository);

const getAllRestaurantsUseCase =
    createGetAllRestaurantsUseCase(mongooseRestaurantRepository);

const updateRestaurantUseCase =
    createUpdateRestaurantUseCase(mongooseRestaurantRepository);

const searchRestaurantsUseCase =
    createSearchRestaurantsUseCase(mongooseRestaurantRepository);

const userCreationUseCase =
    createUserUseCase(mongooseUserRepository);

const mongooseReviewRepository = require('./persistence/mongooseReviewRepository');
const {createGetRestaurantWithReviewsUseCase}=require('../application/usecases/getRestaurantWithReviewsUseCase');
const {createGetTopRestaurantsUseCase}=require('../application/usecases/getTopRestaurantsUseCase');
const {createGetPaginatedRestaurantsUseCase}=require('../application/usecases/getPaginatedRestaurantsUseCase');
const getRestaurantWithReviewsUseCase=createGetRestaurantWithReviewsUseCase(mongooseRestaurantRepository,mongooseReviewRepository,mongooseUserRepository);
const getTopRestaurantsUseCase=createGetTopRestaurantsUseCase(mongooseRestaurantRepository);
const getPaginatedRestaurantsUseCase=createGetPaginatedRestaurantsUseCase(mongooseRestaurantRepository);
const {createReviewUseCase}=require('../application/usecases/createReviewUseCase');
const {createReviewController}=require('../presentation/controllers/reviewController');
const reviewCreationUseCase = createReviewUseCase(mongooseReviewRepository);
const reviewController = createReviewController(reviewCreationUseCase);
const tokenGenerator=require('./security/cryptoTokenGenerator');
const tokenHasher=require('./security/sha256TokenHasher');
const emailSender=require('./email/nodemailerEmailSender');
const {createRequestPasswordResetUseCase}=require('../application/usecases/requestPasswordResetUseCase');
const {createVerifyResetTokenUseCase}=require('../application/usecases/verifyResetTokenUseCase');
const {createResetPasswordUseCase}=require('../application/usecases/resetPasswordUseCase');
const requestPasswordResetUseCase=createRequestPasswordResetUseCase(mongooseUserRepository,tokenGenerator,tokenHasher,emailSender);
const verifyResetTokenUseCase=createVerifyResetTokenUseCase(mongooseUserRepository,tokenHasher);
const resetPasswordUseCase=createResetPasswordUseCase(mongooseUserRepository,tokenHasher);

const restaurantController = createRestaurantController(
    restaurantCreationUseCase,
    getRestaurantByIdUseCase,
    getRestaurantWithReviewsUseCase,
    getAllRestaurantsUseCase,
    updateRestaurantUseCase,
    searchRestaurantsUseCase,
    getTopRestaurantsUseCase,
    getPaginatedRestaurantsUseCase
);

const updateAccountUseCase =
    createUpdateAccountUseCase(mongooseUserRepository);

const userController = createUserController(
    userCreationUseCase,
    updateAccountUseCase
);

const authController = createAuthController(requestPasswordResetUseCase, verifyResetTokenUseCase, resetPasswordUseCase);

const router = createRouter(
    homeController,
    restaurantController,
    userController,
    authController,
    reviewController
);



// Create Express application
const app = express();
// serves up static files from the public folder.

const utils = require('../presentation/utils');
const { getMenuForRole } = require('../presentation/config/menu');
const { createLocalsMiddleware } = require('../presentation/middleware/localsMiddleware');
const { flashMiddleware } = require('../presentation/middleware/flashMiddleware');

app.use(express.static(path.join(__dirname, '../presentation/public')));

//View engine
app.set('views', path.join(__dirname, '../presentation/views'));
app.set('view engine', 'pug');

//request body parsing -> creates the "req.body" object
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Registrar Middleware de Sesión (debe ir antes que el localsMiddleware y el router)
app.use(
  createSessionMiddleware({
    sessionKey: process.env.SESSION_KEY,
    sessionSecret: process.env.SESSION_SECRET,
    databaseUrl: process.env.DATABASE
  })
);

configurePassport(mongooseUserRepository);
app.use(passport.initialize());
app.use(passport.session());

app.use(createLocalsMiddleware(utils, getMenuForRole));
app.use(flashMiddleware);

//Route registration
app.use('/', router);

// Si ninguna ruta ha respondido
app.use(errorHandlers.notFound);

// Gestión de errores
if (app.get('env') === 'development') {
    app.use(errorHandlers.developmentErrors);
}

app.use(errorHandlers.productionErrors);

//Export Express application
module.exports = app;