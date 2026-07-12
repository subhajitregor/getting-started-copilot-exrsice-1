from fastapi.testclient import TestClient

from src.app import app


client = TestClient(app)


def test_unregister_participant_from_activity():
    # Arrange
    activity_name = "Chess Club"
    email = "newstudent@mergington.edu"

    # Act
    signup_response = client.post(
        f"/activities/{activity_name}/signup",
        params={"email": email},
    )
    activities = client.get("/activities").json()

    unregister_response = client.delete(
        f"/activities/{activity_name}/participants/{email}"
    )
    activities_after = client.get("/activities").json()

    # Assert
    assert signup_response.status_code == 200
    assert email in activities[activity_name]["participants"]

    assert unregister_response.status_code == 200
    assert email not in activities_after[activity_name]["participants"]
