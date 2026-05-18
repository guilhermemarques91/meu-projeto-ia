function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      convert: true,       // aplica coerção de tipos (string → number, etc.)
      stripUnknown: true,  // remove campos não declarados no schema
    });
    if (error) {
      const messages = error.details.map((d) => d.message);
      return res.status(422).json({ error: 'Dados inválidos', details: messages });
    }
    req.body = value; // aplica defaults e coerções ao body
    next();
  };
}

module.exports = validate;
