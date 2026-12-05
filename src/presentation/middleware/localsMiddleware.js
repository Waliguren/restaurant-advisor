function createLocalsMiddleware(utils, getMenuForRole) {
    return (req, res, next) => {
        res.locals.utils = utils;
        res.locals.menu = getMenuForRole('user');
        res.locals.currentPath = req.path;
        res.locals.user = req.user || null;
        next();
    };
}
module.exports = {
    createLocalsMiddleware
};