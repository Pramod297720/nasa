export default function softDeleteFilter(schema) {
  // Apply to find queries
  schema.pre(/^find/, function (next) {
    if (!this.getQuery().includeDeleted) {
      this.where({ markedForDeletion: { $ne: true } });
    } else {
      delete this.getQuery().includeDeleted;
    }
    next();
  });

  schema.pre(/^count/, function (next) {
    if (!this.getQuery().includeDeleted) {
      this.where({ markedForDeletion: { $ne: true } });
    } else {
      delete this.getQuery().includeDeleted;
    }
    next();
  });

  // Apply to aggregate queries
  schema.pre("aggregate", function (next) {
    const pipeline = this.pipeline();
    let includeDeleted = false;

    // Check all $match stages for includeDeleted flag
    for (let i = 0; i < pipeline.length; i++) {
      const stage = pipeline[i];
      if (stage.$match && stage.$match.includeDeleted) {
        includeDeleted = true;

        // Remove the includeDeleted flag from this stage
        delete stage.$match.includeDeleted;

        // Only remove the entire stage if it's completely empty
        if (Object.keys(stage.$match).length === 0) {
          pipeline.splice(i, 1);
          i--; // Adjust index after removal
        }
        break; // Found it, no need to check further
      }
    }

    if (!includeDeleted) {
      // Add soft delete filter at the beginning
      this.pipeline().unshift({
        $match: { markedForDeletion: { $ne: true } },
      });
    }
    next();
  });
};
