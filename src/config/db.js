const mongoose=require('mongoose');
//on declare une fonction asynchrone pour la connexion au data base
//elle retourne une promise ,async permet d'utiliser await 
const connectDB=async()=>{
    try{
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");
        }
    catch(err){
        console.error(err.message);
        process.exit(1);
    }
};
module.exports=connectDB;
            


