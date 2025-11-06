const express = require('express'
)

const mongoose= require('mongoose')
// Connect to MongoDB
mongoose.connect("mongodb://localhost:27017/proxy")
const productschema= mongoose.Schema({
    name:String,
    description:String,
    price:Number
})
const redis = require("redis");

const client = redis.createClient({
  url: "redis://127.0.0.1:6379"
});

client.on("error", (err) => console.error("Redis error:", err));

client.connect()
  .then(() => console.log("Connected to Redis"))
  .catch((err) => console.error("Redis connection failed:", err));

const product= mongoose.model('product',productschema)

const app= express()
app.use(express.json())
app.listen(8000,(req,res)=>{
    console.log('server running')
})
app.get('/products/:name', async (req,res)=>{
   const key= "products:"+req.params.name
   console.log(key)
  const cachedata= await client.get(key)
   if(cachedata){
    console.log('cache HIT')
    res.json(JSON.parse(cachedata));
    return
   }
    console.log('cache MISS')
    const  productname= req.params.name
    const data = await product.find({name:productname})
    await client.set(key, JSON.stringify(data), { EX: 6000 });

    res.json(data)
})