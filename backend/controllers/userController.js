function getProfile(req, res) {
  res.json({ success: true, user: { id: req.user.id, name: req.user.name, email: req.user.email, phone: req.user.phone, role: req.user.role } });
}

module.exports = { getProfile };
