import { randomUUID } from "crypto";
import qdrantClient from "../../config/qdrant.js";
import Framework from "../models/framework.schema.js";
import { chunkFramework } from "../utils/chunking.js";
import { genrateEmbedding } from "../utils/embedded.js";
// create a Framework
export const createFramework = async (req, res, next) => {
  try {
    const {
      name,
      shortcode,
      description,
      country,
      controls,
      industry,
      version,
      appliedTo,
      authority,
    } = req.body;
    if (
      !name ||
      !shortcode ||
      !description ||
      !country ||
      !controls ||
      !industry ||
      !authority ||
      !appliedTo
    ) {
      return res.status(400).json({
        message: "All fiels are required ",
      });
    }
    const FindFramework = {
      $or: [{ shortcode }, { version }],
    };
    const IsFrameworkExist = await Framework.findOne(FindFramework);
    if (IsFrameworkExist) {
      return res.status(400).json({
        message: "Framwork alraedy exist",
      });
    }
    const framework = await Framework.create({
      name,
      shortcode,
      description,
      country,
      controls,
      industry,
      version,
      appliedTo,
      authority,
      createdBy: req.user.id,
    });
    // --- PART 2: Sync new framework to Qdrant immediately ---
    try {
      const chunks = chunkFramework(framework); // return chunks of framework
      for (const chunk of chunks) {
        // pass the funcytio to embeddinng to genrate embbeded numbers text => number
        const vector = await genrateEmbedding(chunk.text);
        await qdrantClient.upsert("frameworks", {
          wait: true,
          points: [
            {
              id: randomUUID(),
              vector: vector,
              payload: { text: chunkFramework.text, ...chunk.metadata },
            },
          ],
        });
      }
    } catch (vectorerror) {
      console.error(
        "❌ Failed to save to Vector DB during creation:",
        vectorerror,
      );
      // Not returning error to user as Mongo save was successful, but logging it.
    }

    res.status(200).json({
      success: true,
      message: "framework creted",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: error.message,
    });
  }
};
// get Framework
export const getFramework = async (req, res, next) => {
  try {
    const info = await qdrantClient.getCollections("frameworks");

    console.log(info);
    const framework = await Framework.find({ isActive: true });
    if (!framework || framework.length === 0) {
      return res.status(400).json({
        message: "no framwork found",
      });
    }

    return res.status(200).json({
      data: framework,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: error.message,
    });
  }
};
// --- PART 1: Sync all existing frameworks to Qdrant ---
export const syncFrameworkToVectorDB = async(req,res,next)=>{
  try {
    const frameworks = await Framework.find({isActive: true});
    if(!frameworks || frameworks.length === 0){
      return res.status(400).json({message : "NO Framework found to sync"})
    }
    let totalChunksSynced = 0;
    for(const framework of frameworks){
      //chunks of framework
      const chunks = chunkFramework(framework);
      for(const chunk of chunks){
        // genrate emmbeding text => 0100 ..num
        const vector = await genrateEmbedding(chunk.text);
        // save to Qdrant
        await qdrantClient.upsert("frameworks", {
          wait: true,
          points: [
             {
              id: randomUUID(),
              vector: vector,
              payload: {
                text: chunk.text,
                ...chunk.metadata
              }
            }
          ]
        });
        totalChunksSynced++;

      }
    }
    return res.status(200).json({
      message: `Successfully synced ${frameworks.length} frameworks (${totalChunksSynced} chunks) to Qdrant.`,
    })
  } 
  catch (error) {
    console.error("Vector DB Sync Error:", error);
    return res.status(500).json({
      message: "Failed to sync to Vector DB",
      error: error.message
    })
  }
}
