/**
 * Chunks a MongoDB Framework document into smaller, precise pieces for vectorization.
 * In compliance analysis, the best way to chunk is by individual "Controls".
 *
 * @param {Object} framework - The mongoose Framework document
 * @returns {Array<Object>} - An array of chunk objects containing the text and metadata
 */

export const chunkFramework = (framework) => {
  const chunks = []; // empty conatiner to store data
  // if the framework has no controls then we just verctorze the genral description
  if (!framework.controls || framework.controls.length === 0) {
    const text = `Framework: ${framework.name} (${framework.shortcode})
        Description: ${framework.description || "NO description provided"}
        Authority: ${framework.authority || "N/A"}`;

    // push in conatiner
    chunks.push({
      text,
      metadata: {
        frameworkId: framework._id.toString(),
        frameworkUuid: framework.uuid,
        frameworkName: framework.name,
        shortCode: framework.shortcode,
        isGeneralDescription: true,
         productTypes: [], // no restriction
      },
    });
    return chunks;
  }
  // if the controls is found then
  // Iterate over every control and make it a dedicated chunk
  // ap[plicable product set then goes with that value other vises set for all ]
  framework.controls.forEach((control) => {
    // We construct a rich text string that the AI will understand during semantic search
    const text = `Framework:${framework.name} (${framework.shortCode})
    Control Id: ${control.controlledId} - ${control.title}
    Requirement: ${control.requimentText || "N/A"}
    Description: ${control.description || "N/A"}
    Risk Level: ${control.riskLevel}
    Mandatory: ${control.maindatory ? "Yes" : "No"}
    Weight: ${control.weight}
    Applicable Product Types: ${
      control.productTypes && control.productTypes.length > 0
        ? control.productTypes.join(", ")
        : "All"
    }
    Tags: ${control.tags && control.tags.length > 0 ? control.tags.join(", ") : "None"}
     `;
    chunks.push({
      text, // This is what we will send to Hugging Face
      metadata: {
        // This is what we will save in Qdrant as the Payload
        frameworkId: framework._id.toString(),
        frameworkUuid: framework.uuid,
        frameworkName: framework.name,
        shortCode: framework.shortcode,
        controlId: control.controlledId,
        controlTitle: control.title,
        riskLevel: control.riskLevel,
        isMandatory: control.maindatory,
        weight: control.weight,
        productTypes: control.productTypes || [], // <-- added for filtering
        industries: control.industries || [], // <-- added for filtering
      },
    });
  });
  return chunks;
};
