// Vikunja is a to-do list application to facilitate your life.
// Copyright 2018-present Vikunja and contributors. All rights reserved.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

package red

import (
	"context"
	"errors"
	"strings"
	"time"

	"code.vikunja.io/api/pkg/config"
	"code.vikunja.io/api/pkg/log"
	"github.com/redis/go-redis/v9"
)

var r *redis.Client

// InitRedis initializes a redis connection
func InitRedis() error {
	if r != nil || !config.RedisEnabled.GetBool() {
		return nil
	}

	host := strings.TrimSpace(config.RedisHost.GetString())
	if host == "" {
		return errors.New("redis.host must be set")
	}

	client := redis.NewClient(&redis.Options{
		Addr:     host,
		Password: config.RedisPassword.GetString(),
		DB:       config.RedisDB.GetInt(),
	})

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := client.Ping(ctx).Err(); err != nil {
		_ = client.Close()
		return err
	}
	r = client
	log.Debug("Redis initialized")
	return nil
}

// Required reports whether a configured service needs Redis to run.
func Required() bool {
	return config.KeyvalueType.GetString() == "redis" || config.RateLimitStore.GetString() == "redis"
}

// GetRedis returns a pointer to a redis client
func GetRedis() *redis.Client {
	return r
}
