import {QdrantClient} from '@qdrant/js-client-rest';
import dotenv from 'dotenv';
dotenv.config();
// qudrant create 
const qdrantClient = new QdrantClient({
    url:process.env.QUDRANT_CLUSTER_ENDPOINT ,
    apiKey: process.env.QUDRANT_CLUSTER_KEY,
});
// intilize Framework Collection 
const initFrameworkCollection = async ()=>{
    const collectionName = "frameworks";
    try {
        const res = await qdrantClient.getCollections();
        const exist = res.collections.some(c => c.name === collectionName);
        if(!exist){
             await qdrantClient.createCollection(collectionName, {
                vectors:{
                    size: 384 , // the vector size ud genrated by hugging face model 
                    distance: "Cosine", // Standard distance metric for text embeddings
                }
             });
             // create a payload index so we can filter by framework Id 
             await qdrantClient.createPayloadIndex(collectionName, {
                field_name: "frameworkId",
                field_schema: "keyword",
             });
            console.log(`✅ Qdrant Collection '${collectionName}' created successfully.`);
        }
        else{
            console.log(`ℹ️ Qdrant Collection '${collectionName}' already exists.`); 
        }
    } catch (error) {
        console.error(`❌ Error setting up Qdrant Collection '${collectionName}':`, error)
    }
}

// test collection and intilize
try {
    const res = await qdrantClient.getCollections();
    console.log("Qdrant databse connected", res.collections.length, "collections")
} catch (error) {
    console.error("Qdrant connection error:", error);
}
initFrameworkCollection()
export default qdrantClient;