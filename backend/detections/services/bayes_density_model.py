import os
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.naive_bayes import GaussianNB
from sklearn.preprocessing import LabelEncoder
import joblib

BASE_DIR = Path(__file__).resolve().parent
CSV_PATH = BASE_DIR / "animal_density_training.csv"
MODEL_PATH = BASE_DIR / "animal_density_nb.pkl"

def train_model():
    """
    Train a Naive Bayes model to predict density_label from species + count,
    using the CSV file.
    """
    if not CSV_PATH.exists():
        raise FileNotFoundError(f"CSV not found at {CSV_PATH}")

    df = pd.read_csv(CSV_PATH)

    species_le = LabelEncoder()
    density_le = LabelEncoder()

    df["species_encoded"] = species_le.fit_transform(df["species"])
    df["density_encoded"] = density_le.fit_transform(df["density_label"])

    X = df[["species_encoded", "count"]].values
    y = df["density_encoded"].values

    model = GaussianNB()
    model.fit(X, y)

    joblib.dump(
        {
            "model": model,
            "species_le": species_le,
            "density_le": density_le,
        },
        MODEL_PATH,
    )
    print(f"Model trained and saved to {MODEL_PATH}")

def load_model():
    """
    Load the trained model and encoders.
    """
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model file not found at {MODEL_PATH}. Run train_model() once to create it."
        )
    bundle = joblib.load(MODEL_PATH)
    return bundle["model"], bundle["species_le"], bundle["density_le"]

def get_remark(species, count, label):
    """
    Get the most relevant remark for the predicted label.
    - Try to match species and label, and pick the remark of the closest count less than/equal to given count.
    - If none match, pick smallest count of the label/species as fallback.
    """
    df = pd.read_csv(CSV_PATH)
    filtered = df[(df.species == species) & (df.density_label == label)]
    subset = filtered[filtered['count'] <= count]
    if not subset.empty:
        closest = subset.loc[subset['count'].idxmax()]
        return closest.get('remark', "No remark available.")
    # Fallback: pick first matching label/species
    if not filtered.empty:
        closest = filtered.loc[filtered['count'].idxmin()]
        return closest.get('remark', "No remark available.")
    return "No remark available."

def predict_density(species: str, count: int):
    """
    Predict density label, probabilities and remarks for a given species and count.
    Returns:
      {
        "label": ...,
        "remark": ...,
        "probabilities": {...}
      }
    """
    model, species_le, density_le = load_model()
    species = species.lower()

    if species not in species_le.classes_:
        return {
            "label": "UNKNOWN",
            "remark": "Unknown species.",
            "probabilities": {}
        }

    species_code = species_le.transform([species])[0]
    X = np.array([[species_code, count]])

    y_pred = model.predict(X)[0]
    y_proba = model.predict_proba(X)[0]

    label = density_le.inverse_transform([y_pred])[0]
    proba_dict = {
        density_le.inverse_transform([i])[0]: float(p)
        for i, p in enumerate(y_proba)
    }

    remark = get_remark(species, count, label)
    return {
        "label": label,
        "remark": remark,
        "probabilities": proba_dict,
    }

if __name__ == "__main__":
    # Train once
    train_model()
    # Quick test
    print(predict_density("tiger", 3))
    print(predict_density("monkey", 120))
