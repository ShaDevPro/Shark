# Gradle 9.8.2 wrapper artifact

`gradle-wrapper.jar` is copied from the official Gradle source tag `v9.8.2`, path `gradle/wrapper/gradle-wrapper.jar`.

- Wrapper SHA-256: `3b8a25775a69158b5ad2b1d17a80a88dc7b40a352a73eb27d06c612a7ce68e98`
- Gradle binary distribution SHA-256: `21bd5da2de49b642904077f38c0efdc7778e92b3ed0889392dca61b97e389607`
- License: Apache License 2.0, included in `LICENSE.txt`.
- Upstream source: https://github.com/gradle/gradle/tree/v9.8.2/gradle/wrapper
- Published release checksums: https://gradle.org/release-checksums/

Shark includes the small wrapper JAR in each native Android source export. The full Gradle distribution is cached separately under `server/data/build-tools` so it is not duplicated in project ZIPs or the source checkout.
