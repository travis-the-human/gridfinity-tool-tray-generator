## How to Contribute

### Found an Issue

Feel free to create a new GitHub issue or fix it yourself by creating a Pull Request.

### Creating Pull Requests

Pull requests should target `develop`. `develop` builds the test site (`server-build-test`); a release is a pull request from `develop` into `main`, and merging it rebuilds the live site (`server-build`). Before releasing, run the single UI test and add the changelog entry after testing the changes.

This might be automated when there are more contributions to this repository.
