function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.status(401).json({ error: "Non autorisé. Merci de vous connecter." });
}

function requireCustomer(req, res, next) {
  if (req.session && req.session.customerId) {
    return next();
  }
  return res.status(401).json({ error: "Merci de vous connecter à votre compte." });
}

module.exports = { requireAdmin, requireCustomer };
