const DonneeCapteur = require("../models/DonneeCapteur");
exports.createData = async (req, res) => {
    try{
        const data = await DonneeCapteur.create(req.body);
        res.status(201).json(data);
    }catch (err){
        res.status(400).json({ error: err.message});
    }
}